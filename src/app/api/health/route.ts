import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Liveness + database readiness. Intentionally public (uptime checks cannot
 * authenticate) but returns nothing beyond a status word: no version, no
 * connection string, no error detail. It is not rate limited, so a probe can
 * never lock itself out.
 */
export async function GET() {
  let status: "ok" | "degraded" = "ok";

  try {
    await db.$queryRaw`SELECT 1`;
  } catch (error) {
    status = "degraded";
    logger.error("health.database_unreachable", { error });
  }

  return NextResponse.json(
    { status },
    {
      status: status === "ok" ? 200 : 503,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    },
  );
}
