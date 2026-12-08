import "server-only";
import type { LeadStatus } from "@/features/leads/leads.types";

/** Totals are computed from the lines, never stored, so they cannot drift. */
export function computeTotalCents(items: readonly { priceCents: number }[]): number {
  return items.reduce((sum, item) => sum + item.priceCents, 0);
}

/**
 * Optimistic concurrency: the editor sends the `updatedAt` it loaded. If the stored value
 * differs, someone else saved in between and this save must not overwrite their work.
 */
export function isStaleUpdate(storedUpdatedAt: Date, expectedUpdatedAtIso: string): boolean {
  return storedUpdatedAt.getTime() !== new Date(expectedUpdatedAtIso).getTime();
}

/**
 * Sending a proposal moves an open lead forward to PROPOSAL_SENT, but never moves a lead
 * that is already WON or CLOSED back into the pipeline.
 */
export const LEAD_STATUSES_ADVANCED_ON_SEND = [
  "NEW",
  "CONTACTED",
] as const satisfies readonly LeadStatus[];

/** "2027-01-08" → Date at UTC midnight (Proposal.validUntil is a timestamp column). */
export function isoDateToDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

/** Date → "2027-01-08" (UTC), the format of the editor's date field. */
export function dateToIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
