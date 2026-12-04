import type { NextRequest } from "next/server";

/**
 * Best-effort client IP for coarse rate limiting.
 *
 * These headers are only trustworthy behind a proxy that overwrites them
 * (Vercel, a reverse proxy, etc.); the in-memory limiter is not a substitute
 * for a distributed store in a multi-instance deployment.
 */
export function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}
