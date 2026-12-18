// Server-side proxy for OpenAI so the API key never reaches the browser.
// Defenses, in order: same-origin check, rate limits, body limits, and an allowlist that only
// accepts soups our own generator could have produced.
import { NextResponse } from 'next/server';
import { isValidSoup } from '../../projects/soupfeld/soupValidate';
import { perMinute, perDay, globalPerDay } from './limits';
import { SYSTEM_PROMPT, buildUserPrompt } from './prompt';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_MODEL = 'gpt-4o-mini';
const UPSTREAM_TIMEOUT_MS = 25_000;
const MAX_BODY_BYTES = 4096;

const reply = (body: object, status: number, headers: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

const clientIp = (request: Request): string =>
  request.headers.get('x-real-ip')?.trim() ||
  request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
  'unknown';

// Browsers always send Origin (and usually Sec-Fetch-Site) on a fetch POST. Reject other sites' pages.
const isCrossSite = (request: Request): boolean => {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return true;
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
};

const tooMany = (retryAfterSeconds: number) =>
  reply(
    { error: 'Too many soups! Try again in a little while.' },
    429,
    { 'Retry-After': String(retryAfterSeconds) },
  );

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return reply({ error: 'Recipe generation is not configured.' }, 503);
  }

  if (isCrossSite(request)) {
    return reply({ error: 'Forbidden.' }, 403);
  }

  const ip = clientIp(request);
  for (const [limiter, key] of [[perMinute, ip], [perDay, ip], [globalPerDay, 'all']] as const) {
    const result = limiter.check(key);
    if (!result.allowed) return tooMany(result.retryAfterSeconds);
  }

  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return reply({ error: 'Expected application/json.' }, 415);
  }
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return reply({ error: 'Request too large.' }, 413);
  }

  let soup: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return reply({ error: 'Request too large.' }, 413);
    soup = JSON.parse(text)?.soup;
  } catch {
    return reply({ error: 'Invalid JSON body.' }, 400);
  }

  if (!isValidSoup(soup)) {
    return reply({ error: 'Invalid soup.' }, 400);
  }

  let response: Response;
  try {
    response = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserPrompt(soup) },
        ],
        temperature: 0.8,
        max_completion_tokens: 900,
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      cache: 'no-store',
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    console.error('OpenAI request error:', timedOut ? 'timeout' : error);
    return timedOut
      ? reply({ error: 'The soup took too long. Try again.' }, 504)
      : reply({ error: 'Recipe generation failed.' }, 502);
  }

  if (!response.ok) {
    // Log only status and a short excerpt: enough to debug, never the request (which has the key).
    console.error('OpenAI request failed:', response.status, (await response.text()).slice(0, 500));
    return reply({ error: 'Recipe generation failed.' }, 502);
  }

  let recipe: unknown;
  try {
    recipe = (await response.json())?.choices?.[0]?.message?.content;
  } catch {
    recipe = undefined;
  }
  if (typeof recipe !== 'string' || !recipe.trim()) {
    return reply({ error: 'Recipe generation failed.' }, 502);
  }

  return reply({ recipe: recipe.trim() }, 200);
}
