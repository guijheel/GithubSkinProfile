import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSentryPayload, captureException, sentryStoreEndpoint } from "@/lib/sentry";

const originalDsn = process.env.SENTRY_DSN;

afterEach(() => {
  if (originalDsn === undefined) delete process.env.SENTRY_DSN;
  else process.env.SENTRY_DSN = originalDsn;
  vi.restoreAllMocks();
});

describe("sentryStoreEndpoint", () => {
  it("extracts the project id and key from a DSN", () => {
    expect(sentryStoreEndpoint("https://abc123@sentry.example.com/42")).toEqual({
      endpoint: "https://sentry.example.com/api/42/store/",
      key: "abc123",
    });
  });

  it("rejects a malformed DSN", () => {
    expect(sentryStoreEndpoint("not a url")).toBeNull();
    expect(sentryStoreEndpoint("https://sentry.example.com/42")).toBeNull();
  });
});

describe("buildSentryPayload", () => {
  it("scrubs tokens from the message and the context", () => {
    const payload = buildSentryPayload("failed with ghp_1234567890abcdefghij", {
      accessToken: "plain",
      nested: { authorization: "Bearer abcdefghijkl" },
    });
    const serialized = JSON.stringify(payload);

    expect(serialized).not.toContain("ghp_1234567890abcdefghij");
    expect(serialized).not.toContain("plain");
    expect(serialized).not.toContain("abcdefghijkl");
    expect(payload.event_id).toMatch(/^[a-f0-9]{32}$/);
  });
});

describe("captureException", () => {
  beforeEach(() => {
    delete process.env.SENTRY_DSN;
  });

  it("is a no-op without SENTRY_DSN", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    await captureException("boom", { token: "x" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts a scrubbed event when a DSN is configured", async () => {
    process.env.SENTRY_DSN = "https://key@sentry.example.com/7";
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    await captureException("boom ghp_1234567890abcdefghij", { token: "secret-value" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toBe("https://sentry.example.com/api/7/store/");
    const body = String((init as RequestInit).body);
    expect(body).not.toContain("secret-value");
    expect(body).not.toContain("ghp_1234567890abcdefghij");
  });

  it("never throws when Sentry is unreachable", async () => {
    process.env.SENTRY_DSN = "https://key@sentry.example.com/7";
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));
    await expect(captureException("boom")).resolves.toBeUndefined();
  });
});
