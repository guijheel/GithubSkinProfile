import { afterEach, describe, expect, it, vi } from "vitest";
import { formatLogEntry, logger, redact } from "@/lib/logger";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("formatLogEntry", () => {
  it("emits a single JSON object with a timestamp and level", () => {
    const entry = JSON.parse(formatLogEntry("info", "deploy.prepared", { skinId: "skin-1" })) as {
      time: string;
      level: string;
      message: string;
      context: Record<string, unknown>;
    };

    expect(entry.level).toBe("info");
    expect(entry.message).toBe("deploy.prepared");
    expect(entry.context).toEqual({ skinId: "skin-1" });
    expect(Number.isNaN(Date.parse(entry.time))).toBe(false);
  });

  it("masks sensitive keys at any depth", () => {
    const line = formatLogEntry("error", "failed", {
      token: "abc123",
      nested: { authorization: "Bearer abcdefghijkl", cookie: "gss_session=xyz" },
      headers: { "X-Api-Key": "k" },
    });

    expect(line).not.toContain("abc123");
    expect(line).not.toContain("abcdefghijkl");
    expect(line).not.toContain("gss_session=xyz");
    expect(line).toContain("[REDACTED]");
  });

  it("masks GitHub tokens and bearer headers inside messages", () => {
    const line = formatLogEntry(
      "error",
      "Bad credentials for ghp_1234567890abcdefghij and Bearer abcdefghijklmnop",
    );

    expect(line).not.toContain("ghp_1234567890abcdefghij");
    expect(line).not.toContain("abcdefghijklmnop");
    expect(line).toContain("[REDACTED]");
  });

  it("keeps Error messages and stacks but scrubs them", () => {
    const error = new Error("token ghp_1234567890abcdefghij rejected");
    const redacted = redact(error) as { name: string; message: string; stack?: string };

    expect(redacted.name).toBe("Error");
    expect(redacted.message).toContain("[REDACTED]");
    expect(redacted.message).not.toContain("ghp_");
  });

  it("stops at a bounded depth instead of recursing forever", () => {
    const deep = { a: { b: { c: { d: { e: { f: { g: { h: "too deep" } } } } } } } };
    expect(JSON.stringify(redact(deep))).toContain("[TRUNCATED]");
  });
});

describe("logger", () => {
  it("writes one JSON line per call", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});

    logger.info("health.ok", { latencyMs: 12 });

    expect(log).toHaveBeenCalledTimes(1);
    const line = log.mock.calls[0]?.[0];
    expect(typeof line).toBe("string");
    expect(JSON.parse(String(line))).toMatchObject({
      level: "info",
      message: "health.ok",
      context: { latencyMs: 12 },
    });
  });
});
