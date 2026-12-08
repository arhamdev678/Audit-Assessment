import { describe, expect, it } from "vitest";
import { planLeadUpdate } from "@/features/leads/server/lead-update";
import { AppError } from "@/lib/errors";

const NOW = new Date("2026-12-09T12:00:00Z");

describe("planLeadUpdate", () => {
  it("stamps statusChangedAt when the status really changes", () => {
    const changes = planLeadUpdate("NEW", { status: "CONTACTED" }, { role: "MEMBER", now: NOW });

    expect(changes).toEqual({ status: "CONTACTED", statusChangedAt: NOW });
  });

  it("writes nothing when the status is unchanged", () => {
    const changes = planLeadUpdate("WON", { status: "WON" }, { role: "MEMBER", now: NOW });

    expect(changes).toEqual({});
  });

  it("lets an admin assign and unassign a lead", () => {
    expect(planLeadUpdate("NEW", { assignedToId: "u9" }, { role: "ADMIN", now: NOW })).toEqual({
      assignedToId: "u9",
    });
    expect(planLeadUpdate("NEW", { assignedToId: null }, { role: "ADMIN", now: NOW })).toEqual({
      assignedToId: null,
    });
  });

  it("forbids a member from assigning a lead, even together with a status change", () => {
    const attempt = () =>
      planLeadUpdate(
        "NEW",
        { status: "CONTACTED", assignedToId: "u9" },
        { role: "MEMBER", now: NOW },
      );

    expect(attempt).toThrow(AppError);
    expect(attempt).toThrow(/FORBIDDEN/);
  });
});
