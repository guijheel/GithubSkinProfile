import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";

const mocks = vi.hoisted(() => ({ queryRaw: vi.fn(), loggerError: vi.fn() }));

vi.mock("@/lib/db", () => ({ db: { $queryRaw: mocks.queryRaw } }));
vi.mock("@/lib/logger", () => ({ logger: { error: mocks.loggerError, info: vi.fn() } }));

describe("GET /api/health", () => {
  it("returns ok when the database answers", async () => {
    mocks.queryRaw.mockResolvedValue([{ "?column?": 1 }]);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ status: "ok" });
    expect(response.headers.get("X-Robots-Tag")).toContain("noindex");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.loggerError).not.toHaveBeenCalled();
  });

  it("returns degraded without leaking the database error", async () => {
    mocks.queryRaw.mockRejectedValue(
      new Error("connect ECONNREFUSED postgresql://user:password@host:5432/db"),
    );

    const response = await GET();
    const body = (await response.json()) as { status: string };

    expect(response.status).toBe(503);
    expect(body).toEqual({ status: "degraded" });
    expect(JSON.stringify(body)).not.toContain("ECONNREFUSED");
    expect(mocks.loggerError).toHaveBeenCalledWith(
      "health.database_unreachable",
      expect.objectContaining({ error: expect.any(Error) }),
    );
  });
});
