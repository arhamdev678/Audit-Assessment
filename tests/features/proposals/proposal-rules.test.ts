import { describe, expect, it } from "vitest";
import {
  dateToIsoDate,
  isoDateToDate,
  isStaleUpdate,
  LEAD_STATUSES_ADVANCED_ON_SEND,
} from "@/features/proposals/server/proposal-rules";

describe("isStaleUpdate", () => {
  const stored = new Date("2026-12-09T12:00:00.123Z");

  it("accepts a save based on the version that is stored", () => {
    expect(isStaleUpdate(stored, "2026-12-09T12:00:00.123Z")).toBe(false);
  });

  it("rejects a save based on an older version", () => {
    expect(isStaleUpdate(stored, "2026-12-09T11:59:59.000Z")).toBe(true);
  });

  it("compares instants, not strings", () => {
    expect(isStaleUpdate(stored, "2026-12-09T13:00:00.123+01:00")).toBe(false);
  });
});

describe("LEAD_STATUSES_ADVANCED_ON_SEND", () => {
  it("never moves won or closed leads back to PROPOSAL_SENT", () => {
    expect(LEAD_STATUSES_ADVANCED_ON_SEND).toEqual(["NEW", "CONTACTED"]);
  });
});

describe("validUntil dates", () => {
  it("round-trips a YYYY-MM-DD date through a UTC timestamp", () => {
    expect(dateToIsoDate(isoDateToDate("2027-01-08"))).toBe("2027-01-08");
  });
});
