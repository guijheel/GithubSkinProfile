import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/themes/[id]/export/route";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  update: vi.fn(),
  getCurrentUser: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: { theme: { findUnique: mocks.findUnique, update: mocks.update } },
}));
vi.mock("@/lib/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.rateLimit }));

function request(ip = "203.0.113.10") {
  return new NextRequest("http://localhost:3000/api/themes/theme-1/export?format=json", {
    headers: { "x-forwarded-for": ip },
  });
}

function params(id: string) {
  return { params: Promise.resolve({ id }) };
}

const privateTheme = {
  id: "theme-1",
  userId: "owner-1",
  isPublic: false,
  name: "Private",
  description: null,
  slug: "private",
  document: {},
  user: { username: "owner" },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.rateLimit.mockReturnValue({
    success: true,
    remaining: 59,
    resetAt: Date.now() + 60_000,
    limit: 60,
  });
  mocks.update.mockResolvedValue({});
  mocks.getCurrentUser.mockResolvedValue(null);
});

describe("GET /api/themes/[id]/export", () => {
  it("returns 429 when the IP is over the export limit", async () => {
    mocks.rateLimit.mockReturnValue({
      success: false,
      remaining: 0,
      resetAt: Date.now() + 30_000,
      limit: 60,
    });

    const response = await GET(request(), params("theme-1"));

    expect(response.status).toBe(429);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("returns 404 for an unknown theme", async () => {
    mocks.findUnique.mockResolvedValue(null);
    const response = await GET(request(), params("missing"));
    expect(response.status).toBe(404);
  });

  it("returns 403 for a private theme owned by someone else", async () => {
    mocks.findUnique.mockResolvedValue(privateTheme);
    mocks.getCurrentUser.mockResolvedValue({ id: "someone-else" });

    const response = await GET(request(), params("theme-1"));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "This theme is private." });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("does not export a private theme to a signed-out visitor", async () => {
    mocks.findUnique.mockResolvedValue(privateTheme);
    const response = await GET(request(), params("theme-1"));
    expect(response.status).toBe(403);
  });

  it("exports a built-in theme as JSON", async () => {
    const builtin = BUILTIN_THEMES[0];
    if (!builtin) throw new Error("expected builtin themes");

    const response = await GET(request(), params(`builtin:${builtin.slug}`));

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/json");
    const payload = (await response.json()) as { name: string; schemaVersion: string };
    expect(payload.name).toBe(builtin.theme.name);
    expect(payload.schemaVersion).toBeTruthy();
  });

  it("exports a public theme and counts the download", async () => {
    mocks.findUnique.mockResolvedValue({
      ...privateTheme,
      isPublic: true,
      document: BUILTIN_THEMES[0]?.theme,
    });

    const response = await GET(request(), params("theme-1"));

    expect(response.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "theme-1" },
      data: { downloads: { increment: 1 } },
    });
  });
});
