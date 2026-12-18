import { describe, it, expect } from 'vitest';
import { createRateLimiter } from './rateLimit';

const clock = (start = 0) => {
  let t = start;
  return { now: () => t, advance: (ms: number) => (t += ms) };
};

describe('createRateLimiter', () => {
  it('allows up to the limit, then blocks with a retry time', () => {
    const c = clock();
    const limiter = createRateLimiter({ limit: 2, windowMs: 10_000, now: c.now });

    expect(limiter.check('a')).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
    expect(limiter.check('a')).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 });
    c.advance(2_500);
    expect(limiter.check('a')).toEqual({ allowed: false, remaining: 0, retryAfterSeconds: 8 });
  });

  it('never reports a retry time under one second', () => {
    const c = clock();
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000, now: c.now });
    limiter.check('a');
    c.advance(999);
    expect(limiter.check('a').retryAfterSeconds).toBe(1);
  });

  it('opens a fresh window once the old one expires', () => {
    const c = clock();
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000, now: c.now });
    limiter.check('a');
    expect(limiter.check('a').allowed).toBe(false);

    c.advance(1_000);

    expect(limiter.check('a').allowed).toBe(true);
  });

  it('tracks keys independently', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000 });
    expect(limiter.check('a').allowed).toBe(true);
    expect(limiter.check('b').allowed).toBe(true);
    expect(limiter.check('a').allowed).toBe(false);
  });

  it('evicts expired windows before growing past maxKeys', () => {
    const c = clock();
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000, maxKeys: 2, now: c.now });
    limiter.check('a');
    limiter.check('b');
    c.advance(1_000);

    limiter.check('c');

    expect(limiter.size()).toBe(1);
  });

  it('stays bounded under a flood of live keys by dropping the oldest', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 3 });
    for (let i = 0; i < 100; i++) limiter.check(`ip-${i}`);

    expect(limiter.size()).toBe(3);
    // the newest keys are still limited
    expect(limiter.check('ip-99').allowed).toBe(false);
  });

  it('does not evict when an existing key comes back', () => {
    const limiter = createRateLimiter({ limit: 5, windowMs: 60_000, maxKeys: 2 });
    limiter.check('a');
    limiter.check('b');
    limiter.check('a');
    expect(limiter.size()).toBe(2);
  });

  it('can be reset', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 });
    limiter.check('a');
    limiter.reset();
    expect(limiter.size()).toBe(0);
    expect(limiter.check('a').allowed).toBe(true);
  });
});
