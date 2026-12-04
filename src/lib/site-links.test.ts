import { afterEach, describe, expect, it } from "vitest";
import { getSiteLinks } from "@/lib/site-links";

const KEYS = [
  "NEXT_PUBLIC_GITHUB_REPO_URL",
  "GITHUB_REPO_URL",
  "GITHUB_REPOSITORY_URL",
  "NEXT_PUBLIC_GITHUB_SPONSORS_URL",
  "GITHUB_SPONSORS_URL",
  "NEXT_PUBLIC_BUYMEACOFFEE_URL",
  "BUYMEACOFFEE_URL",
  "VITE_BUYMEACOFFEE_URL",
];

function clear() {
  for (const key of KEYS) delete process.env[key];
}

afterEach(clear);

describe("getSiteLinks", () => {
  it("returns null for every optional link when nothing is configured", () => {
    clear();
    expect(getSiteLinks()).toEqual({ repository: null, sponsor: null, coffee: null });
  });

  it("reads the Next.js public variables", () => {
    process.env.NEXT_PUBLIC_GITHUB_REPO_URL = "https://github.com/example/skin-studio";
    process.env.NEXT_PUBLIC_GITHUB_SPONSORS_URL = "https://github.com/sponsors/example";
    process.env.NEXT_PUBLIC_BUYMEACOFFEE_URL = "https://buymeacoffee.com/example";

    expect(getSiteLinks()).toEqual({
      repository: "https://github.com/example/skin-studio",
      sponsor: "https://github.com/sponsors/example",
      coffee: "https://buymeacoffee.com/example",
    });
  });

  it("accepts the server-only and VITE aliases requested for the footer", () => {
    process.env.BUYMEACOFFEE_URL = "https://buymeacoffee.com/server";
    expect(getSiteLinks().coffee).toBe("https://buymeacoffee.com/server");

    delete process.env.BUYMEACOFFEE_URL;
    process.env.VITE_BUYMEACOFFEE_URL = "https://buymeacoffee.com/vite";
    expect(getSiteLinks().coffee).toBe("https://buymeacoffee.com/vite");
  });

  it("prefers the public variable over the fallbacks", () => {
    process.env.VITE_BUYMEACOFFEE_URL = "https://buymeacoffee.com/vite";
    process.env.NEXT_PUBLIC_BUYMEACOFFEE_URL = "https://buymeacoffee.com/public";
    expect(getSiteLinks().coffee).toBe("https://buymeacoffee.com/public");
  });

  it("rejects invalid and non-http URLs instead of shipping a broken link", () => {
    process.env.NEXT_PUBLIC_BUYMEACOFFEE_URL = "javascript:alert(1)";
    process.env.NEXT_PUBLIC_GITHUB_SPONSORS_URL = "not a url";
    process.env.NEXT_PUBLIC_GITHUB_REPO_URL = "ftp://example.com/repo";

    expect(getSiteLinks()).toEqual({ repository: null, sponsor: null, coffee: null });
  });

  it("normalizes a trailing slash on the repository URL", () => {
    process.env.NEXT_PUBLIC_GITHUB_REPO_URL = "https://github.com/example/repo/";
    expect(getSiteLinks().repository).toBe("https://github.com/example/repo");
  });
});
