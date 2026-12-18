// Small fixed-window rate limiter. State is in memory, so on serverless hosts it is per warm instance:
// it blunts abuse but is not a hard guarantee. Pair it with a spend limit on the OpenAI project.

export interface RateResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface Options {
  limit: number;
  windowMs: number;
  maxKeys?: number;
  now?: () => number;
}

export const createRateLimiter = ({ limit, windowMs, maxKeys = 5000, now = () => Date.now() }: Options) => {
  const windows = new Map<string, { count: number; resetAt: number }>();

  const evict = (time: number) => {
    for (const [key, w] of windows) if (w.resetAt <= time) windows.delete(key);
    // Still full of live keys (e.g. a flood of spoofed IPs): drop the oldest so memory stays bounded.
    while (windows.size >= maxKeys) windows.delete(windows.keys().next().value as string);
  };

  return {
    check(key: string): RateResult {
      const time = now();
      let w = windows.get(key);
      if (!w || w.resetAt <= time) {
        if (!w && windows.size >= maxKeys) evict(time);
        w = { count: 0, resetAt: time + windowMs };
        windows.set(key, w);
      }
      if (w.count >= limit) {
        return { allowed: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil((w.resetAt - time) / 1000)) };
      }
      w.count += 1;
      return { allowed: true, remaining: limit - w.count, retryAfterSeconds: 0 };
    },
    reset() {
      windows.clear();
    },
    size: () => windows.size,
  };
};
