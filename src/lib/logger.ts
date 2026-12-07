/**
 * Structured server logs.
 *
 * One JSON object per line, which is what Vercel/Cloudflare log drains and
 * `jq` expect. Secrets are masked by key name and by value pattern, so a token
 * pasted into an error message never reaches the logs.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogContext = Record<string, unknown>;

const SENSITIVE_KEY =
  /(token|secret|password|authorization|cookie|api[-_]?key|dsn|verifier|credential)/i;

// GitHub tokens (classic, fine-grained, OAuth) and bearer headers that end up in
// a message by accident.
const TOKEN_VALUE = /\b(gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{20,})\b/g;
const BEARER_VALUE = /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi;

const MAX_DEPTH = 6;

function scrubString(value: string) {
  return value.replace(BEARER_VALUE, "Bearer [REDACTED]").replace(TOKEN_VALUE, "[REDACTED]");
}

/** Recursively masks sensitive keys and token-looking values. */
export function redact(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return "[TRUNCATED]";
  if (typeof value === "string") return scrubString(value);
  if (value instanceof Error) {
    return {
      name: value.name,
      message: scrubString(value.message),
      stack: value.stack ? scrubString(value.stack) : undefined,
    };
  }
  if (Array.isArray(value)) return value.map((entry) => redact(entry, depth + 1));
  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      output[key] = SENSITIVE_KEY.test(key) ? "[REDACTED]" : redact(entry, depth + 1);
    }
    return output;
  }
  return value;
}

/** Builds the line that is written. Exported so tests can assert its shape. */
export function formatLogEntry(level: LogLevel, message: string, context?: LogContext) {
  return JSON.stringify({
    time: new Date().toISOString(),
    level,
    message: scrubString(message),
    ...(context === undefined ? {} : { context: redact(context) }),
  });
}

function write(level: LogLevel, message: string, context?: LogContext) {
  const line = formatLogEntry(level, message, context);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);

  if (level === "error") {
    // Optional monitoring: the module is a no-op when SENTRY_DSN is unset, and
    // the dynamic import keeps the application usable if it fails to load.
    void import("@/lib/sentry")
      .then(({ captureException }) => captureException(message, context))
      .catch(() => undefined);
  }
}

export const logger = {
  debug: (message: string, context?: LogContext) => write("debug", message, context),
  info: (message: string, context?: LogContext) => write("info", message, context),
  warn: (message: string, context?: LogContext) => write("warn", message, context),
  error: (message: string, context?: LogContext) => write("error", message, context),
};
