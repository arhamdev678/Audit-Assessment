import { describe, expect, it } from "vitest";
import { NOT_AVAILABLE, formatDate, formatDateTime } from "@/lib/format";

// Dates are always printed in UTC so the server and the visitor's browser render the same text.
describe("date formatters", () => {
  const lateEvening = "2026-12-08T22:30:00.000Z";

  it("prints the UTC calendar date, whatever the machine's time zone", () => {
    expect(formatDate(lateEvening)).toBe("8 Dec 2026");
  });

  it("prints the UTC time and labels it", () => {
    expect(formatDateTime(lateEvening)).toBe("8 Dec 2026, 22:30 UTC");
  });

  it("shows 'Not available' for a missing date", () => {
    expect(formatDate(null)).toBe(NOT_AVAILABLE);
    expect(formatDateTime(undefined)).toBe(NOT_AVAILABLE);
  });
});
