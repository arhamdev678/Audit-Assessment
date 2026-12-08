// Pure editor model for the proposal builder: view → editable draft → validated PUT payload.
import {
  updateProposalSchema,
  type SelectedFinding,
  type UpdateProposalInput,
} from "@/features/proposals/proposals.schema";
import type { ProposalView } from "@/features/proposals/proposals.types";

export const PROPOSAL_CURRENCIES = ["USD", "EUR", "GBP", "PKR", "AED"] as const;

/** A list row with a stable React key, so reordering keeps focus and input state. */
export type ListEntry = { key: string; value: string };

export type ItemDraft = {
  key: string;
  service: string;
  description: string;
  deliverables: ListEntry[];
  /** Raw text from the input; parsed on save. */
  estimatedWeeks: string;
  /** Major units as typed (e.g. "1500.50"); stored as integer cents. */
  price: string;
};

export type ProposalDraft = {
  title: string;
  summary: string;
  objectives: ListEntry[];
  selectedFindings: SelectedFinding[];
  timelineEstimate: string;
  currency: string;
  assumptions: string;
  validUntil: string;
  items: ItemDraft[];
};

/** Field path ("title", "items.0.price", "objectives.2") → first error message. */
export type DraftErrors = Record<string, string>;

const CENTS_PER_UNIT = 100;
const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
const WEEKS_PATTERN = /^\d+$/;

let keySeed = 0;
/** Keys never reach the HTML, so a module counter is safe for server and client renders. */
export function createKey(): string {
  keySeed += 1;
  return `k${keySeed}`;
}

function toEntries(values: string[]): ListEntry[] {
  return values.map((value) => ({ key: createKey(), value }));
}

export function emptyItem(): ItemDraft {
  return {
    key: createKey(),
    service: "",
    description: "",
    deliverables: [],
    estimatedWeeks: "",
    price: "",
  };
}

export function centsToInput(cents: number): string {
  const units = cents / CENTS_PER_UNIT;
  return Number.isInteger(units) ? String(units) : units.toFixed(2);
}

/** "1,500.5" → 150050. null when the text is not a valid amount. */
export function parsePriceToCents(text: string): number | null {
  const normalised = text.trim().replace(/,/g, "");
  if (!PRICE_PATTERN.test(normalised)) return null;
  return Math.round(Number(normalised) * CENTS_PER_UNIT);
}

/** Sum of the prices that parse; used for the live "Estimated total". */
export function draftTotalCents(items: ItemDraft[]): number {
  return items.reduce((total, item) => total + (parsePriceToCents(item.price) ?? 0), 0);
}

export function draftFromView(view: ProposalView): ProposalDraft {
  return {
    title: view.title,
    summary: view.summary ?? "",
    objectives: toEntries(view.objectives),
    selectedFindings: view.selectedFindings,
    timelineEstimate: view.timelineEstimate ?? "",
    currency: view.currency,
    assumptions: view.assumptions ?? "",
    validUntil: view.validUntil ? view.validUntil.slice(0, 10) : "",
    items: view.items.map((item) => ({
      key: createKey(),
      service: item.service,
      description: item.description ?? "",
      deliverables: toEntries(item.deliverables),
      estimatedWeeks: item.estimatedWeeks === null ? "" : String(item.estimatedWeeks),
      price: centsToInput(item.priceCents),
    })),
  };
}

const nullIfBlank = (value: string): string | null => (value.trim() === "" ? null : value.trim());
const nonBlank = (entries: ListEntry[]): string[] =>
  entries.map((entry) => entry.value.trim()).filter((value) => value !== "");

type BuildResult = { ok: true; payload: UpdateProposalInput } | { ok: false; errors: DraftErrors };

/** Converts the draft to the PUT body and validates it with the shared schema. */
export function buildUpdatePayload(draft: ProposalDraft, expectedUpdatedAt: string): BuildResult {
  const errors: DraftErrors = {};
  const items = draft.items.map((item, index) => {
    const priceCents = parsePriceToCents(item.price);
    if (priceCents === null)
      errors[`items.${index}.price`] = "Enter a price like 1500 or 1500.50 (0 is allowed).";
    const weeksText = item.estimatedWeeks.trim();
    if (weeksText !== "" && !WEEKS_PATTERN.test(weeksText)) {
      errors[`items.${index}.estimatedWeeks`] = "Use whole weeks, e.g. 3.";
    }
    return {
      service: item.service,
      description: nullIfBlank(item.description),
      deliverables: nonBlank(item.deliverables),
      estimatedWeeks: weeksText === "" ? null : Number(weeksText),
      priceCents: priceCents ?? 0,
    };
  });

  const parsed = updateProposalSchema.safeParse({
    title: draft.title,
    summary: nullIfBlank(draft.summary),
    objectives: nonBlank(draft.objectives),
    selectedFindings: draft.selectedFindings,
    timelineEstimate: nullIfBlank(draft.timelineEstimate),
    currency: draft.currency,
    assumptions: nullIfBlank(draft.assumptions),
    validUntil: nullIfBlank(draft.validUntil),
    items,
    expectedUpdatedAt,
  });

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".").replace(/\.priceCents$/, ".price");
      errors[path] ??= issue.message;
    }
  }
  if (Object.keys(errors).length > 0 || !parsed.success) return { ok: false, errors };
  return { ok: true, payload: parsed.data };
}
