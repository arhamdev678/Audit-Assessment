import "server-only";

type LogLevel = "debug" | "info" | "warn" | "error";
type LogContext = Record<string, unknown>;

/** Keys whose values must never reach the logs (personal data and secrets). */
const REDACTED_KEYS =
  /pass(word)?|secret|token|cookie|authorization|api[-_]?key|email|^name$|phone/i;

function serializeError(error: unknown): unknown {
  if (!(error instanceof Error)) return error;
  return {
    name: error.name,
    message: error.message,
    ...(process.env.NODE_ENV !== "production" && { stack: error.stack }),
    ...(error.cause !== undefined && { cause: serializeError(error.cause) }),
  };
}

function sanitize(context: LogContext): LogContext {
  const clean: LogContext = {};
  for (const [key, value] of Object.entries(context)) {
    if (REDACTED_KEYS.test(key)) clean[key] = "[redacted]";
    else if (value instanceof Error) clean[key] = serializeError(value);
    else clean[key] = value;
  }
  return clean;
}

function write(level: LogLevel, event: string, context: LogContext = {}) {
  if (level === "debug" && process.env.NODE_ENV === "production") return;
  // One JSON line per event: easy to search in Vercel logs.
  const line = JSON.stringify({
    level,
    event,
    time: new Date().toISOString(),
    ...sanitize(context),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

/**
 * Structured server logger. `event` is a dotted name like "pagespeed.failed".
 * Never pass passwords, tokens, cookies, emails or names (they are redacted by key anyway).
 */
export const logger = {
  debug: (event: string, context?: LogContext) => write("debug", event, context),
  info: (event: string, context?: LogContext) => write("info", event, context),
  warn: (event: string, context?: LogContext) => write("warn", event, context),
  error: (event: string, context?: LogContext) => write("error", event, context),
};
