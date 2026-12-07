import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { middleware } from "@/middleware";

const request = (path: string, headers: Record<string, string> = {}) =>
  new NextRequest(new URL(path, "https://gitskin.test"), { headers });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("CSP middleware", () => {
  it("adds a per-response nonce policy in production", () => {
    vi.stubEnv("NODE_ENV", "production");

    const first = middleware(request("/"));
    const second = middleware(request("/"));
    const policyA = first.headers.get("content-security-policy") ?? "";
    const policyB = second.headers.get("content-security-policy") ?? "";

    expect(policyA).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(policyA).not.toContain("'unsafe-eval'");
    expect(policyA).not.toBe(policyB);
  });

  it("switches to report-only when CSP_REPORT_ONLY is true", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CSP_REPORT_ONLY", "true");
    vi.stubEnv("CSP_REPORT_URI", "https://reports.test/csp");

    const response = middleware(request("/docs"));

    expect(response.headers.get("content-security-policy")).toBeNull();
    expect(response.headers.get("content-security-policy-report-only")).toContain(
      "report-uri https://reports.test/csp",
    );
  });

  it("keeps development free of a policy", () => {
    vi.stubEnv("NODE_ENV", "development");

    const response = middleware(request("/"));

    expect(response.headers.get("content-security-policy")).toBeNull();
    expect(response.headers.get("content-security-policy-report-only")).toBeNull();
  });

  it("skips prefetches", () => {
    vi.stubEnv("NODE_ENV", "production");

    const response = middleware(request("/", { "next-router-prefetch": "1" }));

    expect(response.headers.get("content-security-policy")).toBeNull();
  });

  it("still guards the dashboard before building a policy", () => {
    vi.stubEnv("NODE_ENV", "production");

    const response = middleware(request("/dashboard/themes"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/login?next=%2Fdashboard%2Fthemes");
    expect(response.headers.get("content-security-policy")).toBeNull();
  });
});
