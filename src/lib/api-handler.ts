import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { z, ZodError } from "zod";
import type { ApiFailure, ApiSuccess } from "@/lib/api-types";
import {
  AppError,
  ERROR_CATALOG,
  isAppError,
  type ErrorCode,
  type FieldErrors,
} from "@/lib/errors";
import { logger } from "@/lib/logger";

/** 200/201 JSON success in the standard envelope. */
export function ok<T>(data: T, status = 200): NextResponse<ApiSuccess<T>> {
  return NextResponse.json({ ok: true, data }, { status });
}

/** JSON failure in the standard envelope. Prefer `throw new AppError(...)` inside handlers. */
export function fail(
  code: ErrorCode,
  message: string = ERROR_CATALOG[code].message,
  extra: { fieldErrors?: FieldErrors; retryAfterSeconds?: number } = {},
): NextResponse<ApiFailure> {
  const headers = extra.retryAfterSeconds
    ? { "Retry-After": String(extra.retryAfterSeconds) }
    : undefined;
  return NextResponse.json(
    {
      ok: false,
      error: { code, message, ...(extra.fieldErrors && { fieldErrors: extra.fieldErrors }) },
    },
    { status: ERROR_CATALOG[code].status, headers },
  );
}

/** Reads and parses a JSON body with a Zod schema. Bad JSON or bad shape → VALIDATION_ERROR. */
export async function parseJsonBody<S extends z.ZodType>(
  req: NextRequest,
  schema: S,
): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new AppError("VALIDATION_ERROR", "The request body must be valid JSON.");
  }
  return schema.parse(body);
}

function toFailure(error: unknown, req: NextRequest): NextResponse<ApiFailure> {
  if (isAppError(error)) {
    if (error.status >= 500) {
      logger.error("api.upstream_error", {
        method: req.method,
        path: req.nextUrl.pathname,
        code: error.code,
        error,
      });
    }
    return fail(error.code, error.userMessage, {
      fieldErrors: error.fieldErrors,
      retryAfterSeconds: error.retryAfterSeconds,
    });
  }
  if (error instanceof ZodError) {
    const { fieldErrors } = z.flattenError(error);
    return fail("VALIDATION_ERROR", undefined, { fieldErrors: fieldErrors as FieldErrors });
  }
  logger.error("api.unhandled_error", { method: req.method, path: req.nextUrl.pathname, error });
  return fail("INTERNAL");
}

/**
 * Wraps every route handler: maps AppError → its status/code, ZodError → VALIDATION_ERROR with
 * fieldErrors, anything else → INTERNAL (logged, never leaked). Lets Next.js control-flow
 * errors (redirect, notFound) pass through.
 *
 * @example
 * export const GET = withApiHandler(async (req, ctx: RouteContext<"/api/audits/[id]">) => {
 *   const { id } = await ctx.params;
 *   return ok(await findAuditView(id));
 * });
 */
export function withApiHandler<Ctx>(
  handler: (req: NextRequest, ctx: Ctx) => Promise<Response>,
): (req: NextRequest, ctx: Ctx) => Promise<Response> {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (error) {
      unstable_rethrow(error);
      return toFailure(error, req);
    }
  };
}
