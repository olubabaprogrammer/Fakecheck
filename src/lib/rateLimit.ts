export const RATE_LIMIT_MAX_REQUESTS = 10;
export const RATE_LIMIT_WINDOW_MS = 60_000;

type Bucket = { timestamps: number[]; windowMs: number };

const buckets = new Map<string, Bucket>();

const SWEEP_INTERVAL_MS = 60_000;
let lastSweep = 0;

/** Drops buckets that no longer count, so the map cannot grow forever. */
function sweep(now: number) {
  if (now - lastSweep < SWEEP_INTERVAL_MS) return;
  lastSweep = now;

  for (const [key, bucket] of buckets) {
    const newest = bucket.timestamps[bucket.timestamps.length - 1];
    if (newest === undefined || now - newest >= bucket.windowMs) {
      buckets.delete(key);
    }
  }
}

/** Forgets the attempts of one key. */
export function resetRateLimit(key: string) {
  buckets.delete(key);
}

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

  sweep(now);

  const bucket = buckets.get(key) ?? { timestamps: [], windowMs };
  bucket.windowMs = windowMs;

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
