import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, cspHeaderName } from "@/lib/csp";
import { SESSION_COOKIE, isSessionToken } from "@/lib/session-cookie";

const PROTECTED_PREFIXES = ["/dashboard"];

/** Requests that must stay out of the nonce machinery. */
function isPrefetch(request: NextRequest) {
  return (
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch" ||
    request.headers.get("sec-purpose")?.includes("prefetch") === true
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = isSessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix)) && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Prefetches are thrown away by the router, so they skip the nonce work.
  if (isPrefetch(request)) return NextResponse.next();

  // Development keeps the previous behaviour: no policy, so HMR and React
  // tooling are not restricted. Production always enforces the nonce policy.
  if (process.env.NODE_ENV !== "production") return NextResponse.next();

  const nonce = btoa(crypto.randomUUID());
  const reportOnly = process.env.CSP_REPORT_ONLY === "true";
  const policy = buildCsp(nonce, { reportUri: process.env.CSP_REPORT_URI });
  const header = cspHeaderName(reportOnly);

  // Next reads the policy from the request to nonce its own inline scripts.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set(header, policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set(header, policy);
  return response;
}

export const config = {
  matcher: [
    // Pages only: API routes, static assets, feeds and generated files do not
    // need a nonce and must not pay for one.
    "/((?!api|_next/static|_next/image|favicon.ico|branding|theme\\.schema\\.json|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest).*)",
  ],
};
