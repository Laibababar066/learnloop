/**
 * SR-03: Sliding-Window Rate Limiter
 * In-memory sliding window rate limiter per IP / identifier.
 */

interface RateLimitEntry {
  timestamps: number[];
}

const store = new Map<string, RateLimitEntry>();

// Cleanup stale entries every 5 minutes
setInterval(
  () => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      entry.timestamps = entry.timestamps.filter((t) => now - t < 15 * 60 * 1000);
      if (entry.timestamps.length === 0) store.delete(key);
    }
  },
  5 * 60 * 1000,
);

export interface RateLimitCheckResult {
  isAllowed: boolean;
  remaining: number;
  resetSeconds: number;
}

export function checkRateLimit(
  key: string,
  maxRequests: number = 10,
  windowSeconds: number = 60,
): RateLimitCheckResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0] ?? now;
    const resetSeconds = Math.ceil((oldest + windowMs - now) / 1000);
    return {
      isAllowed: false,
      remaining: 0,
      resetSeconds,
    };
  }

  entry.timestamps.push(now);
  store.set(key, entry);

  return {
    isAllowed: true,
    remaining: maxRequests - entry.timestamps.length,
    resetSeconds: windowSeconds,
  };
}
