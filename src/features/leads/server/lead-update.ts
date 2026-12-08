import "server-only";
import type { Session } from "@/features/auth/auth.types";
import type { UpdateLeadInput } from "@/features/leads/leads.schema";
import type { LeadStatus } from "@/features/leads/leads.types";
import type { LeadChanges } from "@/features/leads/server/leads.repository";
import { canAssignLeads } from "@/features/auth/server/authorization";
import { AppError } from "@/lib/errors";

/**
 * Pure: turns a validated PATCH body into the columns to write.
 * A real status change also stamps statusChangedAt; assigning is ADMIN-only.
 * @throws AppError FORBIDDEN when a non-admin tries to (un)assign
 */
export function planLeadUpdate(
  currentStatus: LeadStatus,
  input: UpdateLeadInput,
  ctx: { role: Session["role"]; now: Date },
): LeadChanges {
  const changes: LeadChanges = {};

  if (input.assignedToId !== undefined) {
    if (!canAssignLeads(ctx.role)) {
      throw new AppError("FORBIDDEN", "Only an admin can assign leads.");
    }
    changes.assignedToId = input.assignedToId;
  }

  if (input.status !== undefined && input.status !== currentStatus) {
    changes.status = input.status;
    changes.statusChangedAt = ctx.now;
  }

  return changes;
}
