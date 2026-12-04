/**
 * Lightweight fixed-window rate limiter.
 *
 * Adequate for a single Node process (self-hosting, local development and
 * warm serverless instances). For multi-region deployments swap the store for
 * Upstash Redis or Vercel KV — the API is intentionally tiny.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

function prune(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  // A hostile spray of unique identifiers must not grow the heap forever.
  while (buckets.size >= MAX_BUCKETS) {
    const oldest = buckets.keys().next().value;
    if (!oldest) break;
    buckets.delete(oldest);
  }
}

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  resetAt: number;
  limit: number;
};

export function rateLimit(
  identifier: string,
  limit = 20,
  windowMs = 60_000,
): RateLimitResult {
  const now = Date.now();
  if (buckets.size >= MAX_BUCKETS) prune(now);
  const bucket = buckets.get(identifier);

  if (!bucket || bucket.resetAt <= now) {
    const fresh = { count: 1, resetAt: now + windowMs };
    buckets.set(identifier, fresh);
    return { success: true, remaining: limit - 1, resetAt: fresh.resetAt, limit };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return { success: false, remaining: 0, resetAt: bucket.resetAt, limit };
  }
  return {
    success: true,
    remaining: limit - bucket.count,
    resetAt: bucket.resetAt,
    limit,
  };
}
