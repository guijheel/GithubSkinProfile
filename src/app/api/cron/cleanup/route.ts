import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/crypto";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { AUDIT_RETENTION_DAYS } from "@/lib/retention";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401, headers: { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" } },
  );
}

/**
 * Daily maintenance, triggered by Vercel Cron (`vercel.json`) with
 * `Authorization: Bearer $CRON_SECRET`. The comparison is constant-time so the
 * endpoint cannot be used to guess the secret byte by byte.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";

  if (!secret || !provided || !safeEqual(provided, secret)) {
    return unauthorized();
  }

  const now = new Date();
  const cutoff = new Date(now.getTime() - AUDIT_RETENTION_DAYS * 24 * 60 * 60 * 1000);

  try {
    const [sessions, profileAudits, repoAudits] = await db.$transaction([
      db.session.deleteMany({ where: { expiresAt: { lte: now } } }),
      db.profileAudit.deleteMany({ where: { createdAt: { lt: cutoff } } }),
      db.repoAudit.deleteMany({ where: { createdAt: { lt: cutoff } } }),
    ]);

    const deleted = {
      sessions: sessions.count,
      profileAudits: profileAudits.count,
      repoAudits: repoAudits.count,
    };
    logger.info("cron.cleanup", deleted);

    return NextResponse.json(
      { status: "ok", deleted },
      { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } },
    );
  } catch (error) {
    logger.error("cron.cleanup_failed", { error });
    return NextResponse.json(
      { status: "error" },
      { status: 500, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } },
    );
  }
}
