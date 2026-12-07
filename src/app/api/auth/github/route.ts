import { NextResponse, type NextRequest } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { githubOauthUrl } from "@/lib/github";
import { env, oauthCallbackUrl } from "@/lib/env";
import { logger } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import { safeNextPath } from "@/lib/redirects";
import { clientIp } from "@/lib/request-ip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "gss_oauth_state";
const VERIFIER_COOKIE = "gss_oauth_verifier";
const NEXT_COOKIE = "gss_oauth_next";

export async function GET(request: NextRequest) {
  if (!env.githubClientId || !env.githubClientSecret) {
    return NextResponse.redirect(
      new URL("/login?error=oauth_not_configured", env.appUrl),
    );
  }

  const ip = clientIp(request);
  if (!rateLimit(`oauth-start:${ip}`, 30, 60_000).success) {
    return NextResponse.redirect(
      new URL("/login?error=rate_limited", env.appUrl),
    );
  }

  const next = safeNextPath(request.nextUrl.searchParams.get("next"));

  const state = randomBytes(16).toString("hex");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const authorizeUrl = githubOauthUrl(state, challenge);

  const response = NextResponse.redirect(authorizeUrl);
  response.headers.set("Cache-Control", "no-store");
  const secure = env.isProduction;
  const options = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: 600,
  };
  response.cookies.set(STATE_COOKIE, state, options);
  response.cookies.set(VERIFIER_COOKIE, verifier, options);
  response.cookies.set(NEXT_COOKIE, next, options);

  // Logged for debugging the OAuth app configuration.
  logger.info("auth.redirect_uri", { url: oauthCallbackUrl() });
  return response;
}
