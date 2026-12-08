import "server-only";
import { z } from "zod";
import { findingCategorySchema } from "@/features/audit/audit.schema";
import type { CategoryScores, CoreMetrics, Finding, Severity } from "@/features/audit/audit.types";
import { AppError } from "@/lib/errors";

/**
 * Pure PageSpeed Insights (v5) response parser: no I/O, no clock.
 * Parses loosely (one malformed audit never sinks the whole report) and never invents values:
 * anything PageSpeed did not return becomes `null`, never 0.
 */

// ── Lighthouse thresholds ─────────────────────────────────────────────────────
/** Lighthouse "pass" band starts at 0.9; anything below is a finding. */
const PASS_FROM = 0.9;
/** Lighthouse "fail" (red) band is below 0.5. */
const FAIL_BELOW = 0.5;
/** Category weight from which a failing audit moves the category score a lot (a11y "serious"+). */
const HIGH_IMPACT_WEIGHT = 5;
/** Estimated savings that a visitor clearly notices. */
const MAJOR_SAVINGS_MS = 1_000;
const MINOR_SAVINGS_MS = 100;
const MAX_DESCRIPTION_LENGTH = 400;

/** auditRefs groups that are never user-facing findings (screenshots, raw traces, etc.). */
const HIDDEN_GROUPS = new Set(["hidden"]);
/** Audits that cannot be judged automatically or did not apply/run. */
const SKIPPED_MODES = new Set(["manual", "notApplicable", "error"]);
/** CLS savings are unitless, so they never count as milliseconds. */
const UNITLESS_SAVINGS_KEYS = new Set(["CLS"]);

const SEVERITY_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2, INFO: 3 } as const satisfies Record<
  Severity,
  number
>;

/** Lighthouse audit id → our CoreMetrics key. */
const METRIC_AUDITS = {
  "first-contentful-paint": "firstContentfulPaintMs",
  "largest-contentful-paint": "largestContentfulPaintMs",
  "total-blocking-time": "totalBlockingTimeMs",
  "speed-index": "speedIndexMs",
  "cumulative-layout-shift": "cumulativeLayoutShift",
} as const satisfies Record<string, keyof CoreMetrics>;

// ── Loose input schemas ───────────────────────────────────────────────────────
const lighthouseAuditSchema = z.object({
  id: z.string().min(1),
  title: z.string().default(""),
  description: z.string().default(""),
  score: z.number().nullable().default(null),
  scoreDisplayMode: z.string().default("numeric"),
  displayValue: z.string().optional(),
  numericValue: z.number().optional(),
  metricSavings: z.record(z.string(), z.number()).optional(),
  details: z
    .object({
      overallSavingsMs: z.number().optional(),
      overallSavingsBytes: z.number().optional(),
    })
    .optional(),
});
type LighthouseAudit = z.infer<typeof lighthouseAuditSchema>;

const auditRefSchema = z.object({
  id: z.string().min(1),
  weight: z.number().default(0),
  group: z.string().optional(),
});

const lighthouseCategorySchema = z.object({
  title: z.string().default(""),
  score: z.number().nullable().default(null),
  auditRefs: z.array(z.unknown()).default([]),
});
type LighthouseCategory = z.infer<typeof lighthouseCategorySchema>;

const pageSpeedResponseSchema = z.object({
  lighthouseResult: z.object({
    lighthouseVersion: z.string().optional(),
    fetchTime: z.string().optional(),
    requestedUrl: z.string().optional(),
    finalUrl: z.string().optional(),
    finalDisplayedUrl: z.string().optional(),
    categories: z.record(z.string(), z.unknown()).default({}),
    audits: z.record(z.string(), z.unknown()).default({}),
  }),
});

// ── Output types ──────────────────────────────────────────────────────────────
type TrimmedAudit = {
  id: string;
  title: string;
  score: number | null;
  displayValue: string | null;
  numericValue: number | null;
};

/** Evidence kept in AuditResult.raw: no screenshots, `details` blobs, i18n or stack packs. */
export type TrimmedPageSpeedRaw = {
  lighthouseVersion: string | null;
  fetchTime: string | null;
  requestedUrl: string | null;
  finalUrl: string | null;
  categories: Record<string, { title: string; score: number | null }>;
  audits: Record<string, TrimmedAudit>;
};

export type ParsedPageSpeedReport = {
  scores: CategoryScores;
  metrics: CoreMetrics;
  /** Sorted HIGH → INFO. */
  findings: Finding[];
  /** Lighthouse version, for source attribution. */
  sourceVersion: string | null;
  /** When Lighthouse ran the test (ISO), if reported. */
  fetchedAt: string | null;
  raw: TrimmedPageSpeedRaw;
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function parseRecordValues<T>(
  record: Record<string, unknown>,
  schema: z.ZodType<T>,
): Map<string, T> {
  const parsed = new Map<string, T>();
  for (const [key, value] of Object.entries(record)) {
    const result = schema.safeParse(value);
    if (result.success) parsed.set(key, result.data);
  }
  return parsed;
}

function toScore100(score: number | null | undefined): number | null {
  if (score === null || score === undefined || !Number.isFinite(score)) return null;
  // PageSpeed returns 0–1; the UI and PDF use the 0–100 scale people know from Lighthouse.
  return Math.round(Math.min(Math.max(score, 0), 1) * 100);
}

function toAuditScore(score: number | null): number | null {
  return score === null || !Number.isFinite(score) ? null : Math.min(Math.max(score, 0), 1);
}

/** "[Learn more](https://…)" → "Learn more"; drops the trailing "Learn more…" sentence. */
export function toPlainDescription(markdown: string): string {
  const text = markdown
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\s*Learn (more|how)\b[^.]*\.?\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > MAX_DESCRIPTION_LENGTH
    ? `${text.slice(0, MAX_DESCRIPTION_LENGTH - 1).trimEnd()}…`
    : text;
}

/** Largest estimated time saving in ms (metricSavings or legacy overallSavingsMs). */
function savingsMsOf(audit: LighthouseAudit): number {
  const metricSavings = Object.entries(audit.metricSavings ?? {})
    .filter(([metric]) => !UNITLESS_SAVINGS_KEYS.has(metric))
    .map(([, value]) => value);
  return Math.max(0, audit.details?.overallSavingsMs ?? 0, ...metricSavings);
}

function hasAnySavings(audit: LighthouseAudit): boolean {
  const anyMetricSaving = Object.values(audit.metricSavings ?? {}).some((value) => value > 0);
  return anyMetricSaving || (audit.details?.overallSavingsBytes ?? 0) > 0 || savingsMsOf(audit) > 0;
}

/** Should this audit become a finding? (Failing or average score, or informative with savings.) */
function isFinding(audit: LighthouseAudit): boolean {
  if (SKIPPED_MODES.has(audit.scoreDisplayMode)) return false;
  if (audit.scoreDisplayMode === "informative" || audit.score === null) {
    return hasAnySavings(audit);
  }
  return audit.score < PASS_FROM;
}

/**
 * Severity rule (documented in the PR):
 * - HIGH:   estimated savings ≥ 1 s, OR failing score (< 0.5) on an audit weighted ≥ 5 in its category.
 * - MEDIUM: failing score on a lower-weight audit, OR average score (0.5–0.9) on an audit that
 *           counts towards the category score, OR an unscored audit / any audit with ≥ 100 ms savings.
 * - LOW:    average score on an unweighted audit with small or no savings.
 * - INFO:   unscored (informative) audit with only small savings.
 */
export function deriveSeverity(input: {
  score: number | null;
  weight: number;
  savingsMs: number;
}): Severity {
  const { score, weight, savingsMs } = input;
  if (savingsMs >= MAJOR_SAVINGS_MS) return "HIGH";
  if (score === null) return savingsMs >= MINOR_SAVINGS_MS ? "MEDIUM" : "INFO";
  if (score < FAIL_BELOW) return weight >= HIGH_IMPACT_WEIGHT ? "HIGH" : "MEDIUM";
  if (weight > 0 || savingsMs >= MINOR_SAVINGS_MS) return "MEDIUM";
  return "LOW";
}

type RankedFinding = { finding: Finding; savingsMs: number; weight: number };

function compareFindings(a: RankedFinding, b: RankedFinding): number {
  return (
    SEVERITY_RANK[a.finding.severity] - SEVERITY_RANK[b.finding.severity] ||
    b.savingsMs - a.savingsMs ||
    b.weight - a.weight ||
    a.finding.id.localeCompare(b.finding.id)
  );
}

function collectFindings(
  categories: Map<string, LighthouseCategory>,
  audits: Map<string, LighthouseAudit>,
): Finding[] {
  const ranked = new Map<string, RankedFinding>();

  for (const category of findingCategorySchema.options) {
    const refs = categories.get(category)?.auditRefs ?? [];
    for (const rawRef of refs) {
      const ref = auditRefSchema.safeParse(rawRef);
      if (!ref.success || ranked.has(ref.data.id)) continue;
      if (ref.data.group && HIDDEN_GROUPS.has(ref.data.group)) continue;

      const audit = audits.get(ref.data.id);
      if (!audit || !isFinding(audit)) continue;

      const score = audit.scoreDisplayMode === "informative" ? null : toAuditScore(audit.score);
      const savingsMs = savingsMsOf(audit);
      ranked.set(audit.id, {
        savingsMs,
        weight: ref.data.weight,
        finding: {
          id: audit.id,
          category,
          title: audit.title,
          description: toPlainDescription(audit.description),
          severity: deriveSeverity({ score, weight: ref.data.weight, savingsMs }),
          displayValue: audit.displayValue?.trim() || null,
          score,
        },
      });
    }
  }

  return [...ranked.values()].sort(compareFindings).map(({ finding }) => finding);
}

function collectMetrics(audits: Map<string, LighthouseAudit>): CoreMetrics {
  const metrics: CoreMetrics = {
    firstContentfulPaintMs: null,
    largestContentfulPaintMs: null,
    totalBlockingTimeMs: null,
    speedIndexMs: null,
    cumulativeLayoutShift: null,
  };
  for (const [auditId, key] of Object.entries(METRIC_AUDITS)) {
    const value = audits.get(auditId)?.numericValue;
    if (value === undefined || !Number.isFinite(value)) continue;
    // Millisecond columns are integers in the DB; CLS is unitless and kept exact.
    metrics[key] = key === "cumulativeLayoutShift" ? value : Math.round(value);
  }
  return metrics;
}

function trimAudit(audit: LighthouseAudit): TrimmedAudit {
  return {
    id: audit.id,
    title: audit.title,
    score: toAuditScore(audit.score),
    displayValue: audit.displayValue ?? null,
    numericValue: audit.numericValue ?? null,
  };
}

function isValidIsoDate(value: string | undefined): value is string {
  return value !== undefined && !Number.isNaN(Date.parse(value));
}

/**
 * Turns a raw PageSpeed Insights v5 response into scores, core metrics, findings and a trimmed
 * evidence object.
 * @throws AppError PAGESPEED_FAILED when the body has no usable `lighthouseResult`.
 */
export function parsePageSpeedReport(body: unknown): ParsedPageSpeedReport {
  const parsed = pageSpeedResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError("PAGESPEED_FAILED", undefined, {
      cause: { reason: "unexpected PageSpeed response shape", issues: parsed.error.issues.length },
    });
  }

  const lighthouse = parsed.data.lighthouseResult;
  const categories = parseRecordValues(lighthouse.categories, lighthouseCategorySchema);
  const audits = parseRecordValues(lighthouse.audits, lighthouseAuditSchema);

  const scores: CategoryScores = {
    performance: toScore100(categories.get("performance")?.score),
    accessibility: toScore100(categories.get("accessibility")?.score),
    bestPractices: toScore100(categories.get("best-practices")?.score),
    seo: toScore100(categories.get("seo")?.score),
  };
  const metrics = collectMetrics(audits);
  const findings = collectFindings(categories, audits);

  const evidenceIds = [...findings.map((finding) => finding.id), ...Object.keys(METRIC_AUDITS)];
  const trimmedAudits: Record<string, TrimmedAudit> = {};
  for (const id of evidenceIds) {
    const audit = audits.get(id);
    if (audit) trimmedAudits[id] = trimAudit(audit);
  }

  const trimmedCategories: TrimmedPageSpeedRaw["categories"] = {};
  for (const [id, category] of categories) {
    trimmedCategories[id] = { title: category.title, score: toAuditScore(category.score) };
  }

  const sourceVersion = lighthouse.lighthouseVersion?.trim() || null;
  const fetchedAt = isValidIsoDate(lighthouse.fetchTime)
    ? new Date(lighthouse.fetchTime).toISOString()
    : null;

  return {
    scores,
    metrics,
    findings,
    sourceVersion,
    fetchedAt,
    raw: {
      lighthouseVersion: sourceVersion,
      fetchTime: fetchedAt,
      requestedUrl: lighthouse.requestedUrl ?? null,
      finalUrl: lighthouse.finalDisplayedUrl ?? lighthouse.finalUrl ?? null,
      categories: trimmedCategories,
      audits: trimmedAudits,
    },
  };
}
