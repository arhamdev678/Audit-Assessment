// Client-safe: no `server-only`, no env, no Prisma. Imported by both server code and UI.

/**
 * The only error codes the app may return. Each has an HTTP status, a safe user-facing
 * message, and whether the UI should offer a Retry button.
 */
export const ERROR_CATALOG = {
  INVALID_URL: {
    status: 400,
    message: "Please enter a valid website address, like https://example.com.",
    retryable: false,
  },
  BLOCKED_URL: {
    status: 400,
    message: "This address can't be checked. Please enter a public website.",
    retryable: false,
  },
  SITE_UNREACHABLE: {
    status: 422,
    message: "We couldn't reach this website. Check the address and try again.",
    retryable: true,
  },
  PAGESPEED_QUOTA: {
    status: 503,
    message: "Our analysis service is busy right now. Please try again in a few minutes.",
    retryable: true,
  },
  PAGESPEED_TIMEOUT: {
    status: 504,
    message: "The analysis took too long. Please try again.",
    retryable: true,
  },
  PAGESPEED_FAILED: {
    status: 502,
    message: "We couldn't analyse this website right now. Please try again.",
    retryable: true,
  },
  AI_UNAVAILABLE: {
    status: 503,
    message: "Recommendations are not available right now. Your scores are saved.",
    retryable: true,
  },
  AI_QUOTA: {
    status: 503,
    message: "The AI limit is full right now. Please try again later. Your scores are saved.",
    retryable: true,
  },
  RATE_LIMITED: {
    status: 429,
    message: "Too many requests. Please wait a moment and try again.",
    retryable: true,
  },
  VALIDATION_ERROR: {
    status: 400,
    message: "Please check the highlighted fields.",
    retryable: false,
  },
  UNAUTHORIZED: { status: 401, message: "Please log in to continue.", retryable: false },
  FORBIDDEN: { status: 403, message: "You don't have permission to do this.", retryable: false },
  NOT_FOUND: {
    status: 404,
    message: "We couldn't find what you were looking for.",
    retryable: false,
  },
  CONFLICT: {
    status: 409,
    message: "This was changed by someone else. Reload and try again.",
    retryable: true,
  },
  INTERNAL: {
    status: 500,
    message: "Something went wrong on our side. Please try again.",
    retryable: true,
  },
} as const satisfies Record<string, { status: number; message: string; retryable: boolean }>;

export type ErrorCode = keyof typeof ERROR_CATALOG;

export type FieldErrors = Record<string, string[]>;

type AppErrorOptions = {
  /** Internal detail for logs only. Never sent to the client. */
  cause?: unknown;
  fieldErrors?: FieldErrors;
  /** Sent as the `Retry-After` header for RATE_LIMITED. */
  retryAfterSeconds?: number;
};

/** A known, expected failure with a safe message. Anything else is treated as INTERNAL. */
export class AppError extends Error {
  readonly status: number;
  readonly fieldErrors?: FieldErrors;
  readonly retryAfterSeconds?: number;

  constructor(
    readonly code: ErrorCode,
    readonly userMessage: string = ERROR_CATALOG[code].message,
    options: AppErrorOptions = {},
  ) {
    super(`${code}: ${userMessage}`, { cause: options.cause });
    this.name = "AppError";
    this.status = ERROR_CATALOG[code].status;
    this.fieldErrors = options.fieldErrors;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === "string" && Object.hasOwn(ERROR_CATALOG, value);
}

/** Safe message for a stored or received code (e.g. AuditResult.errorCode). */
export function messageForCode(code: string | null | undefined): string {
  return isErrorCode(code) ? ERROR_CATALOG[code].message : ERROR_CATALOG.INTERNAL.message;
}

export function isRetryable(code: ErrorCode): boolean {
  return ERROR_CATALOG[code].retryable;
}

/** For logs: turn anything thrown into a short string without leaking objects. */
export function toErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Unknown error";
}
