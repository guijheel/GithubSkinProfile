import { randomBytes } from "node:crypto";
import { redact } from "@/lib/logger";

/**
 * Minimal Sentry reporter.
 *
 * The project does not ship the full SDK: errors are logged locally, and when
 * `SENTRY_DSN` is set they are also posted to the DSN's store endpoint as a
 * single envelope-free event. Without a DSN every function returns immediately.
 * Payloads are scrubbed with the logger's redaction rules.
 */

export type SentryPayload = {
  event_id: string;
  timestamp: string;
  platform: "node";
  level: "error";
  logger: "gitskin";
  environment: string;
  message: { formatted: string };
  extra: unknown;
};

export function buildSentryPayload(message: string, context?: unknown): SentryPayload {
  return {
    event_id: randomBytes(16).toString("hex"),
    timestamp: new Date().toISOString(),
    platform: "node",
    level: "error",
    logger: "gitskin",
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "development",
    message: { formatted: String(redact(message)) },
    extra: redact(context ?? {}),
  };
}

/** Parses `https://<key>@host/<projectId>` into the store endpoint + key. */
export function sentryStoreEndpoint(dsn: string): { endpoint: string; key: string } | null {
  try {
    const url = new URL(dsn);
    const key = url.username;
    const projectId = url.pathname.split("/").filter(Boolean).pop();
    if (!key || !projectId) return null;
    return { endpoint: `${url.protocol}//${url.host}/api/${projectId}/store/`, key };
  } catch {
    return null;
  }
}

/**
 * Best-effort: monitoring must never break the request that reported the
 * error, so every failure is swallowed.
 */
export async function captureException(message: string, context?: unknown) {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  const target = sentryStoreEndpoint(dsn);
  if (!target) {
    console.warn("[sentry] SENTRY_DSN is not a valid Sentry DSN; event dropped.");
    return;
  }

  try {
    await fetch(target.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Sentry-Auth": [
          "Sentry sentry_version=7",
          `sentry_key=${target.key}`,
          "sentry_client=gitskin/1.0",
        ].join(", "),
      },
      body: JSON.stringify(buildSentryPayload(message, context)),
      signal: AbortSignal.timeout(2_000),
    });
  } catch {
    // Network failure, DNS, timeout: already logged locally.
  }
}
