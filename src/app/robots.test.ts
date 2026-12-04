import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("robots", () => {
  it("allows public pages, blocks private routes and advertises the sitemap", () => {
    vi.stubEnv("APP_URL", "https://gitskin.example");
    vi.stubEnv("NODE_ENV", "production");

    const result = robots();
    expect(result.sitemap).toBe("https://gitskin.example/sitemap.xml");
    expect(result.rules).toEqual([
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/api"],
      },
    ]);
  });

  it("blocks preview deployments entirely", () => {
    vi.stubEnv("APP_URL", "https://preview.gitskin.example");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");

    const result = robots();
    expect(result.rules).toEqual([{ userAgent: "*", disallow: "/" }]);
    expect(result.sitemap).toBeUndefined();
  });

  it("blocks indexing when APP_URL is still localhost", () => {
    vi.stubEnv("APP_URL", "http://localhost:3000");
    vi.stubEnv("NODE_ENV", "production");

    const result = robots();
    expect(result.rules).toEqual([{ userAgent: "*", disallow: "/" }]);
  });
});
