import { describe, expect, it } from "vitest";
import {
  CSP_HEADER,
  CSP_REPORT_ONLY_HEADER,
  THEME_SITE_CSP,
  buildCsp,
  cspHeaderName,
} from "@/lib/csp";

const directive = (policy: string, name: string) =>
  policy.split("; ").find((entry) => entry.startsWith(`${name} `)) ?? "";

describe("application CSP", () => {
  it("enforces the nonce policy in production", () => {
    const policy = buildCsp("abc123");

    expect(directive(policy, "script-src")).toBe(
      "script-src 'self' 'nonce-abc123' 'strict-dynamic'",
    );
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("base-uri 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("frame-ancestors 'self'");
    expect(policy).toContain("form-action 'self' https://github.com");
    expect(policy).toContain("style-src 'self' 'unsafe-inline'");
    expect(policy).toContain("img-src 'self' data: blob: https:");
    expect(policy).toContain("font-src 'self' data:");
    expect(policy).toContain("connect-src 'self'");
    expect(policy).toContain("media-src 'self' https:");
    expect(policy).toContain("frame-src 'self'");
    expect(policy).toContain("upgrade-insecure-requests");
  });

  it("never allows inline or eval scripts in production", () => {
    const policy = buildCsp("abc123");
    const script = directive(policy, "script-src");

    expect(script).not.toContain("'unsafe-inline'");
    expect(script).not.toContain("'unsafe-eval'");
  });

  it("allows eval in development only", () => {
    expect(directive(buildCsp("dev", { isDev: true }), "script-src")).toContain("'unsafe-eval'");
    expect(buildCsp("dev", { isDev: true })).not.toContain("'unsafe-inline' 'strict-dynamic'");
  });

  it("appends an optional report collector", () => {
    expect(buildCsp("abc123", { reportUri: "/api/csp-report" })).toContain(
      "report-uri /api/csp-report",
    );
    expect(buildCsp("abc123")).not.toContain("report-uri");
  });

  it("switches to report-only without moving the directives", () => {
    expect(cspHeaderName(true)).toBe(CSP_REPORT_ONLY_HEADER);
    expect(cspHeaderName(false)).toBe(CSP_HEADER);
  });
});

describe("theme site CSP", () => {
  it("blocks everything except inline styles and https images", () => {
    expect(THEME_SITE_CSP).toContain("default-src 'none'");
    expect(THEME_SITE_CSP).toContain("style-src 'unsafe-inline'");
    expect(THEME_SITE_CSP).toContain("img-src data: https:");
    expect(THEME_SITE_CSP).toContain("base-uri 'none'");
    expect(THEME_SITE_CSP).toContain("form-action 'none'");
    expect(THEME_SITE_CSP).not.toContain("script-src");
    expect(THEME_SITE_CSP).not.toContain("unsafe-eval");
  });
});
