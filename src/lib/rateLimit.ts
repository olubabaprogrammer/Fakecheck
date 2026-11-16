export const RATE_LIMIT_MAX_REQUESTS = 10;
export const RATE_LIMIT_WINDOW_MS = 60_000;

type Bucket = { timestamps: number[] };

const buckets = new Map<string, Bucket>();

/**
 * Simple in-memory rate limit: at most `RATE_LIMIT_MAX_REQUESTS` requests per
 * key per `RATE_LIMIT_WINDOW_MS`.
 *
 * The store is per process and per machine, so this limit is weak: it resets
 * when the server restarts and it is not shared between instances. A real
 * deployment needs a shared store (Redis or the database) so the limit
 * applies to the whole fleet.
 *
 * `options` lets a caller use a different limit for its own key. Every key
 * has its own bucket, so the window of one key never affects another.
 */
export function checkRateLimit(
  key: string,
  now: number = Date.now(),
  options: { maxRequests?: number; windowMs?: number } = {},
): { allowed: boolean; retryAfterSeconds: number } {
  const maxRequests = options.maxRequests ?? RATE_LIMIT_MAX_REQUESTS;
  const windowMs = options.windowMs ?? RATE_LIMIT_WINDOW_MS;

  const bucket = buckets.get(key) ?? { timestamps: [] };

  bucket.timestamps = bucket.timestamps.filter(
    (timestamp) => now - timestamp < windowMs,
  );

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    buckets.set(key, bucket);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((oldest + windowMs - now) / 1000),
      ),
    };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  return { allowed: true, retryAfterSeconds: 0 };
}
