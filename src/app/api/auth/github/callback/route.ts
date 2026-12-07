import { NextResponse, type NextRequest } from "next/server";
import {
  exchangeGithubCode,
  fetchGithubProfile,
  fetchPrimaryEmail,
  saveGithubConnection,
} from "@/lib/github";
import { db } from "@/lib/db";
import { createSession } from "@/lib/session";
import { logger } from "@/lib/logger";
import { env } from "@/lib/env";
import { safeEqual } from "@/lib/crypto";
import { safeNextPath } from "@/lib/redirects";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "gss_oauth_state";
const VERIFIER_COOKIE = "gss_oauth_verifier";
const NEXT_COOKIE = "gss_oauth_next";

function fail(reason: string) {
  const url = new URL("/login", env.appUrl);
  url.searchParams.set("error", reason);
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");

  if (oauthError) return fail("access_denied");
  if (!code || !state) return fail("missing_code");

  const storedState = request.cookies.get(STATE_COOKIE)?.value;
  const verifier = request.cookies.get(VERIFIER_COOKIE)?.value;
  if (!storedState || !verifier || !safeEqual(storedState, state)) {
    return fail("invalid_state");
  }

  try {
    const { token, scopes } = await exchangeGithubCode(code, verifier);
    const profile = await fetchGithubProfile(token);
    const email = profile.email ?? (await fetchPrimaryEmail(token));

    const user = await db.user.upsert({
      where: { githubId: profile.id },
      create: {
        githubId: profile.id,
        username: profile.login,
        email,
        name: profile.name,
        avatar: profile.avatar_url,
        bio: profile.bio,
        location: profile.location,
        blog: profile.blog,
        company: profile.company,
        twitter: profile.twitter_username,
        followers: profile.followers,
        following: profile.following,
        publicRepos: profile.public_repos,
        lastSyncedAt: new Date(),
      },
      update: {
        username: profile.login,
        email,
        name: profile.name,
        avatar: profile.avatar_url,
        bio: profile.bio,
        location: profile.location,
        blog: profile.blog,
        company: profile.company,
        twitter: profile.twitter_username,
        followers: profile.followers,
        following: profile.following,
        publicRepos: profile.public_repos,
        lastSyncedAt: new Date(),
      },
    });

    await saveGithubConnection({
      userId: user.id,
      login: profile.login,
      token,
      scopes: scopes.length ? scopes : env.githubScopes,
    });
    await createSession(user.id);

    const destination = safeNextPath(request.cookies.get(NEXT_COOKIE)?.value);

    const response = NextResponse.redirect(new URL(destination, env.appUrl));
    response.headers.set("Cache-Control", "no-store");
    response.cookies.delete(STATE_COOKIE);
    response.cookies.delete(VERIFIER_COOKIE);
    response.cookies.delete(NEXT_COOKIE);
    return response;
  } catch (error) {
    logger.error("auth.callback_failed", { error });
    return fail("oauth_failed");
  }
}
