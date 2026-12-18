import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { fetchRecipe, MESSAGES } from './recipeClient';

const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), init);

describe('fetchRecipe', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('posts the soup to our API route, never to OpenAI directly', async () => {
    fetchMock.mockResolvedValue(json({ recipe: 'Stir.' }));
    const signal = new AbortController().signal;

    await fetchRecipe('Jerry soup', signal);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/recipe');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ soup: 'Jerry soup' });
    expect(init.headers).not.toHaveProperty('Authorization');
    expect(init.signal).toBe(signal);
  });

  it('returns the recipe on success', async () => {
    fetchMock.mockResolvedValue(json({ recipe: 'Stir.' }));
    expect(await fetchRecipe('soup')).toEqual({ ok: true, recipe: 'Stir.' });
  });

  it('reports a rate limit with the Retry-After wait', async () => {
    fetchMock.mockResolvedValue(json({}, { status: 429, headers: { 'Retry-After': '42' } }));
    expect(await fetchRecipe('soup')).toEqual({ ok: false, error: MESSAGES.rateLimited(42) });
  });

  it('reports a rate limit without a usable Retry-After', async () => {
    fetchMock.mockResolvedValue(json({}, { status: 429, headers: { 'Retry-After': 'soon' } }));
    expect(await fetchRecipe('soup')).toEqual({ ok: false, error: MESSAGES.rateLimited(null) });
  });

  it.each([
    [503, MESSAGES.unavailable],
    [504, MESSAGES.timeout],
    [500, MESSAGES.generic],
    [502, MESSAGES.generic],
    [400, MESSAGES.generic],
  ])('maps HTTP %i to a friendly message', async (status, error) => {
    fetchMock.mockResolvedValue(json({ error: 'internal detail' }, { status }));
    expect(await fetchRecipe('soup')).toEqual({ ok: false, error });
  });

  it('reports a network failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await fetchRecipe('soup')).toEqual({ ok: false, error: MESSAGES.offline });
  });

  it.each([
    ['a non-JSON body', new Response('<html>')],
    ['a missing recipe', json({})],
    ['a blank recipe', json({ recipe: '  ' })],
    ['a non-string recipe', json({ recipe: 7 })],
  ])('treats %s as an error, not as a recipe', async (_label, response) => {
    fetchMock.mockResolvedValue(response);
    expect(await fetchRecipe('soup')).toEqual({ ok: false, error: MESSAGES.generic });
  });

  it('pluralizes the wait correctly', () => {
    expect(MESSAGES.rateLimited(1)).toContain('1 second.');
    expect(MESSAGES.rateLimited(2)).toContain('2 seconds.');
  });
});
