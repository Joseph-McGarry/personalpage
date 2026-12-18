import { createRateLimiter } from './rateLimit';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

// Burst control, a per-visitor daily cap, and a global daily cap that bounds the worst-case OpenAI bill.
export const perMinute = createRateLimiter({ limit: 4, windowMs: MINUTE });
export const perDay = createRateLimiter({ limit: 25, windowMs: DAY });
export const globalPerDay = createRateLimiter({ limit: 400, windowMs: DAY, maxKeys: 1 });

export const resetLimits = () => {
  perMinute.reset();
  perDay.reset();
  globalPerDay.reset();
};
