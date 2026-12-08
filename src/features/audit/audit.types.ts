// Client-safe view models for audits. Plain, serialisable data only (dates as ISO strings).
import type { z } from "zod";
import type {
  findingCategorySchema,
  findingSchema,
  severitySchema,
} from "@/features/audit/audit.schema";
import type { AiView } from "@/features/recommendations/recommendations.types";
import type { AuditStatus, Device, StepStatus } from "@/generated/prisma/enums";
import type { ErrorCode } from "@/lib/errors";

export type { AuditStatus, Device, StepStatus };
export type Finding = z.infer<typeof findingSchema>;
export type FindingCategory = z.infer<typeof findingCategorySchema>;
export type Severity = z.infer<typeof severitySchema>;

/** 0–100 per category. `null` = PageSpeed did not return it → show "Not available", never 0. */
export type CategoryScores = {
  performance: number | null;
  accessibility: number | null;
  bestPractices: number | null;
  seo: number | null;
};

export type CoreMetrics = {
  firstContentfulPaintMs: number | null;
  largestContentfulPaintMs: number | null;
  totalBlockingTimeMs: number | null;
  speedIndexMs: number | null;
  cumulativeLayoutShift: number | null;
};

export type DeviceResultView = {
  device: Device;
  status: StepStatus;
  /** Set when status = FAILED. */
  errorCode: ErrorCode | null;
  errorMessage: string | null;
  scores: CategoryScores;
  metrics: CoreMetrics;
  /** Sorted by severity (HIGH first). Empty when the run failed. */
  findings: Finding[];
  fetchedAt: string | null;
};

/** Everything the public results page and the audit PDF need. */
export type AuditView = {
  id: string;
  url: string;
  hostname: string;
  status: AuditStatus;
  /** Lighthouse version, for source attribution. */
  sourceVersion: string | null;
  createdAt: string;
  completedAt: string | null;
  /** Always two entries, in DEVICE_ORDER (MOBILE, DESKTOP). */
  results: DeviceResultView[];
  ai: AiView;
};

/** Returned by POST /api/audits. */
export type CreateAuditResult = {
  auditId: string;
  status: AuditStatus;
  /** Set when contact details were given and a lead was created. */
  leadId: string | null;
};

/** Row in the admin audits list. */
export type AuditListItem = {
  id: string;
  url: string;
  hostname: string;
  status: AuditStatus;
  aiStatus: StepStatus;
  createdAt: string;
  mobilePerformance: number | null;
  desktopPerformance: number | null;
  leadCount: number;
};
