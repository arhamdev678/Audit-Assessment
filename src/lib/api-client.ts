// Client-safe helper for calling our own /api routes from Client Components.
// It always resolves to the envelope, so UI code handles one shape and never a thrown error.
import type { ApiFailure, ApiResponse } from "@/lib/api-types";
import { ERROR_CATALOG, isErrorCode } from "@/lib/errors";

const NETWORK_FAILURE: ApiFailure = {
  ok: false,
  error: {
    code: "INTERNAL",
    message: "We couldn't reach the server. Check your connection and try again.",
  },
};

type JsonBody = Record<string, unknown> | unknown[];

export async function apiRequest<T>(
  url: string,
  init: Omit<RequestInit, "body"> & { body?: JsonBody } = {},
): Promise<ApiResponse<T>> {
  const { body, headers, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers: {
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    return NETWORK_FAILURE;
  }

  try {
    const json = (await response.json()) as ApiResponse<T>;
    if (json.ok || isErrorCode(json.error?.code)) return json;
  } catch {
    // Non-JSON body (e.g. a platform error page): fall through to a safe generic error.
  }
  return { ok: false, error: { code: "INTERNAL", message: ERROR_CATALOG.INTERNAL.message } };
}
