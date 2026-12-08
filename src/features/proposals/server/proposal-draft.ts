import "server-only";
import { PROPOSAL_DEFAULTS, SERVICE_CATEGORY_ORDER, SERVICE_TEMPLATES } from "@/config/proposals";
import { CATEGORY_LABELS } from "@/features/audit/audit.constants";
import type { AuditView, FindingCategory } from "@/features/audit/audit.types";
import type {
  FindingRef,
  ProposalItemInput,
  SelectedFinding,
} from "@/features/proposals/proposals.schema";
import { dateToIsoDate } from "@/features/proposals/server/proposal-rules";
import { formatDate } from "@/lib/format";

// Pure functions that pre-fill a proposal draft. No database, no clock (the caller passes `now`).

const MAX_TITLE_LENGTH = 200;
const MAX_DELIVERABLES = 20;
const MAX_DELIVERABLE_LENGTH = 300;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Turns `{ device, id }` references into snapshots of real findings from the audit.
 * Unknown references are dropped (the client cannot inject findings); duplicates are removed.
 */
export function resolveFindingRefs(
  refs: readonly FindingRef[],
  audit: AuditView | null,
): SelectedFinding[] {
  if (!audit) return [];
  const seen = new Set<string>();
  const selected: SelectedFinding[] = [];

  for (const ref of refs) {
    const key = `${ref.device}:${ref.id}`;
    if (seen.has(key)) continue;
    const result = audit.results.find((item) => item.device === ref.device);
    const finding = result?.findings.find((item) => item.id === ref.id);
    if (!finding) continue;
    seen.add(key);
    selected.push({
      device: ref.device,
      id: finding.id,
      title: finding.title,
      severity: finding.severity,
      category: finding.category,
    });
  }
  return selected;
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/** ["A", "B", "C"] → "A, B and C" */
function joinWithAnd(parts: readonly string[]): string {
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

function pluralWeeks(weeks: number): string {
  return weeks === 1 ? "1 week" : `${weeks} weeks`;
}

/**
 * Lines can run in parallel (shortest = longest single line) or one after another
 * (longest = sum), so the estimate is a range, e.g. "3–7 weeks (estimate)".
 */
export function formatTimelineEstimate(weeks: readonly number[]): string | null {
  if (weeks.length === 0) return null;
  const shortest = Math.max(...weeks);
  const longest = weeks.reduce((sum, value) => sum + value, 0);
  const range = shortest === longest ? pluralWeeks(shortest) : `${shortest}–${longest} weeks`;
  return `${range} (estimate)`;
}

/** YYYY-MM-DD (UTC), the format the editor's date field and `updateProposalSchema` use. */
export function addDaysAsIsoDate(now: Date, days: number): string {
  return dateToIsoDate(new Date(now.getTime() + days * MS_PER_DAY));
}

function groupByCategory(findings: readonly SelectedFinding[]) {
  const groups = new Map<FindingCategory, SelectedFinding[]>();
  for (const category of SERVICE_CATEGORY_ORDER) {
    const inCategory = findings.filter((finding) => finding.category === category);
    if (inCategory.length > 0) groups.set(category, inCategory);
  }
  return groups;
}

function buildItem(category: FindingCategory, findings: readonly SelectedFinding[]) {
  const template = SERVICE_TEMPLATES[category];
  const findingTitles = [...new Set(findings.map((finding) => finding.title))];
  const deliverables = [...findingTitles, ...template.deliverables]
    .slice(0, MAX_DELIVERABLES)
    .map((text) => truncate(text, MAX_DELIVERABLE_LENGTH));

  return {
    service: template.service,
    description: template.description,
    deliverables,
    estimatedWeeks: template.estimatedWeeks,
    priceCents: template.priceCents,
  } satisfies ProposalItemInput;
}

type DraftContext = {
  businessName: string | null;
  audit: { hostname: string; createdAt: string } | null;
  now: Date;
};

function buildSummary(
  findings: readonly SelectedFinding[],
  categories: readonly FindingCategory[],
  ctx: DraftContext,
): string {
  const source = ctx.audit
    ? `the Google PageSpeed Insights audit of ${ctx.audit.hostname} run on ${formatDate(ctx.audit.createdAt)}`
    : "your website";
  if (findings.length === 0) {
    return `This proposal outlines how we can help improve ${source}. Add the services you want to include below.`;
  }

  const highCount = findings.filter((finding) => finding.severity === "HIGH").length;
  const findingsText =
    findings.length === 1 ? "1 selected finding" : `${findings.length} selected findings`;
  const severityText = highCount > 0 ? ` (${highCount} high severity)` : "";
  const areas = joinWithAnd(categories.map((category) => CATEGORY_LABELS[category]));

  return (
    `This proposal is based on ${source}. It addresses ${findingsText}${severityText} in ${areas}. ` +
    "The services below describe how we would resolve them. Prices and timelines are estimates."
  );
}

export type ProposalDraft = {
  title: string;
  summary: string;
  objectives: string[];
  items: ProposalItemInput[];
  timelineEstimate: string | null;
  currency: string;
  /** YYYY-MM-DD */
  validUntil: string;
  assumptions: string;
};

/**
 * Pre-fills a draft from the selected findings and the service templates in config/proposals.
 * Uses only real findings and configured placeholder estimates: no invented metrics.
 */
export function buildProposalDraft(
  findings: readonly SelectedFinding[],
  ctx: DraftContext,
): ProposalDraft {
  const groups = groupByCategory(findings);
  const categories = [...groups.keys()];
  const items = categories.map((category) => buildItem(category, groups.get(category) ?? []));
  const target = ctx.businessName?.trim() || ctx.audit?.hostname;
  const title = target
    ? `${PROPOSAL_DEFAULTS.titlePrefix} for ${target}`
    : PROPOSAL_DEFAULTS.titlePrefix;

  return {
    title: truncate(title, MAX_TITLE_LENGTH),
    summary: buildSummary(findings, categories, ctx),
    objectives: categories.map((category) => SERVICE_TEMPLATES[category].objective),
    items,
    timelineEstimate: formatTimelineEstimate(
      items.flatMap((item) => (item.estimatedWeeks === null ? [] : [item.estimatedWeeks])),
    ),
    currency: PROPOSAL_DEFAULTS.currency,
    validUntil: addDaysAsIsoDate(ctx.now, PROPOSAL_DEFAULTS.validityDays),
    assumptions: PROPOSAL_DEFAULTS.assumptions,
  };
}
