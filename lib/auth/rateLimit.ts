interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;

const globalRateMap =
  (globalThis as unknown as { __fpRateLimitMap?: Map<string, RateLimitBucket> })
    .__fpRateLimitMap || new Map<string, RateLimitBucket>();
(globalThis as unknown as { __fpRateLimitMap?: Map<string, RateLimitBucket> }).__fpRateLimitMap =
  globalRateMap;

export function getClientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return headers.get('x-real-ip') || 'unknown-ip';
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const bucket = globalRateMap.get(key);

  if (!bucket || now >= bucket.resetAt) {
    return { allowed: true, remaining: MAX_ATTEMPTS, retryAfterSeconds: 0 };
  }

  if (bucket.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remaining: MAX_ATTEMPTS - bucket.count,
    retryAfterSeconds: 0,
  };
}

export function recordFailedLoginAttempt(key: string): {
  remaining: number;
  locked: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const existing = globalRateMap.get(key);

  if (!existing || now >= existing.resetAt) {
    globalRateMap.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { remaining: MAX_ATTEMPTS - 1, locked: false, retryAfterSeconds: 0 };
  }

  const nextCount = existing.count + 1;
  globalRateMap.set(key, { count: nextCount, resetAt: existing.resetAt });

  return {
    remaining: Math.max(0, MAX_ATTEMPTS - nextCount),
    locked: nextCount >= MAX_ATTEMPTS,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function clearLoginRateLimit(key: string): void {
  globalRateMap.delete(key);
}
