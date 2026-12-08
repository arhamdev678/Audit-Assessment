// Client-safe types for the JSON response envelope used by every API route.
import type { ErrorCode, FieldErrors } from "@/lib/errors";

export type ApiSuccess<T> = { ok: true; data: T };

export type ApiFailure = {
  ok: false;
  error: { code: ErrorCode; message: string; fieldErrors?: FieldErrors };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};
