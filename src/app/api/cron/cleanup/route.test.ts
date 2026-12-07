import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/cron/cleanup/route";
import { AUDIT_RETENTION_DAYS } from "@/lib/retention";

const mocks = vi.hoisted(() => ({
  sessionDelete: vi.fn(),
  profileAuditDelete: vi.fn(),
  repoAuditDelete: vi.fn(),
  transaction: vi.fn(),
  info: vi.fn(),
  error: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    session: { deleteMany: mocks.sessionDelete },
    profileAudit: { deleteMany: mocks.profileAuditDelete },
    repoAudit: { deleteMany: mocks.repoAuditDelete },
    $transaction: mocks.transaction,
  },
}));
vi.mock("@/lib/logger", () => ({ logger: { info: mocks.info, error: mocks.error } }));

const originalSecret = process.env.CRON_SECRET;

function request(authorization?: string) {
  return new Request("http://localhost:3000/api/cron/cleanup", {
    headers: authorization ? { authorization } : undefined,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.CRON_SECRET = "cron-secret-value";
  mocks.transaction.mockResolvedValue([{ count: 2 }, { count: 1 }, { count: 3 }]);
});

afterEach(() => {
  if (originalSecret === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = originalSecret;
});

describe("GET /api/cron/cleanup", () => {
  it("rejects a request without a secret", async () => {
    const response = await GET(request());
    expect(response.status).toBe(401);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects a wrong secret", async () => {
    const response = await GET(request("Bearer not-the-secret"));
    expect(response.status).toBe(401);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects everything when CRON_SECRET is not configured", async () => {
    delete process.env.CRON_SECRET;
    const response = await GET(request("Bearer "));
    expect(response.status).toBe(401);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("purges expired sessions and old audits with the right cut-offs", async () => {
    const before = Date.now();
    const response = await GET(request("Bearer cron-secret-value"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      deleted: { sessions: 2, profileAudits: 1, repoAudits: 3 },
    });

    const sessionFilter = mocks.sessionDelete.mock.calls[0]?.[0] as {
      where: { expiresAt: { lte: Date } };
    };
    expect(sessionFilter.where.expiresAt.lte.getTime()).toBeGreaterThanOrEqual(before);

    const auditFilter = mocks.profileAuditDelete.mock.calls[0]?.[0] as {
      where: { createdAt: { lt: Date } };
    };
    const cutoff = auditFilter.where.createdAt.lt.getTime();
    const expected = before - AUDIT_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    expect(Math.abs(cutoff - expected)).toBeLessThan(5_000);

    expect(mocks.repoAuditDelete).toHaveBeenCalledWith({
      where: { createdAt: { lt: auditFilter.where.createdAt.lt } },
    });
    expect(mocks.info).toHaveBeenCalledWith("cron.cleanup", {
      sessions: 2,
      profileAudits: 1,
      repoAudits: 3,
    });
  });

  it("returns 500 without leaking details when the purge fails", async () => {
    mocks.transaction.mockRejectedValue(new Error("database is down"));
    const response = await GET(request("Bearer cron-secret-value"));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ status: "error" });
    expect(mocks.error).toHaveBeenCalled();
  });
});
