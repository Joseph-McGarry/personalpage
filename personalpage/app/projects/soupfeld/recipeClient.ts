// Calls our own /api/recipe route; the OpenAI key stays on the server.

export type RecipeResult = { ok: true; recipe: string } | { ok: false; error: string };

export const MESSAGES = {
  generic: 'No soup for you! The kitchen had a problem. Try again.',
  offline: "No soup for you! Couldn't reach the kitchen. Check your connection.",
  unavailable: "The soup kitchen is closed right now. Come back later.",
  timeout: 'The soup took too long. Try again.',
  rateLimited: (seconds: number | null) =>
    seconds
      ? `No soup for you! Too many orders. Come back in ${seconds} second${seconds === 1 ? '' : 's'}.`
      : 'No soup for you! Too many orders. Come back in a little while.',
};

const retryAfter = (response: Response): number | null => {
  const seconds = Number(response.headers.get('Retry-After'));
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null;
};

export const fetchRecipe = async (soup: string, signal?: AbortSignal): Promise<RecipeResult> => {
  let response: Response;
  try {
    response = await fetch('/api/recipe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ soup }),
      signal,
    });
  } catch {
    return { ok: false, error: MESSAGES.offline };
  }

  if (response.status === 429) return { ok: false, error: MESSAGES.rateLimited(retryAfter(response)) };
  if (response.status === 503) return { ok: false, error: MESSAGES.unavailable };
  if (response.status === 504) return { ok: false, error: MESSAGES.timeout };
  if (!response.ok) return { ok: false, error: MESSAGES.generic };

  try {
    const { recipe } = await response.json();
    if (typeof recipe === 'string' && recipe.trim()) return { ok: true, recipe };
  } catch {
    // fall through
  }
  return { ok: false, error: MESSAGES.generic };
};
