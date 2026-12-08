import { describe, expect, it } from "vitest";
import { AppError, ERROR_CATALOG, isErrorCode, messageForCode } from "@/lib/errors";

describe("AppError", () => {
  it("takes its status and default message from the catalog", () => {
    const error = new AppError("SITE_UNREACHABLE");
    expect(error.status).toBe(422);
    expect(error.userMessage).toBe(ERROR_CATALOG.SITE_UNREACHABLE.message);
  });

  it("keeps the internal cause out of the user message", () => {
    const error = new AppError("PAGESPEED_FAILED", undefined, {
      cause: new Error("HTTP 500 from googleapis"),
    });
    expect(error.userMessage).not.toContain("googleapis");
    expect(error.cause).toBeInstanceOf(Error);
  });
});

describe("messageForCode", () => {
  it("returns the catalog message for a known code and a generic one otherwise", () => {
    expect(messageForCode("AI_UNAVAILABLE")).toBe(ERROR_CATALOG.AI_UNAVAILABLE.message);
    expect(messageForCode("SOMETHING_ELSE")).toBe(ERROR_CATALOG.INTERNAL.message);
    expect(messageForCode(null)).toBe(ERROR_CATALOG.INTERNAL.message);
  });

  it("recognises only catalog codes", () => {
    expect(isErrorCode("NOT_FOUND")).toBe(true);
    expect(isErrorCode("toString")).toBe(false);
  });
});
