import "server-only";
import { findingsSchema } from "@/features/audit/audit.schema";
import type { CategoryScores, CoreMetrics, Device, Finding } from "@/features/audit/audit.types";
import { recommendationsSchema } from "@/features/recommendations/recommendations.schema";
import type { Recommendation } from "@/features/recommendations/recommendations.types";
import type { AuditStatus, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

// Prisma queries only. No business rules: the service decides statuses and error codes.

/** What the service saves for one device run. */
export type DeviceResultWrite =
  | {
      device: Device;
      status: "SUCCESS";
      scores: CategoryScores;
      metrics: CoreMetrics;
      findings: Finding[];
      raw: Prisma.InputJsonValue;
      fetchedAt: Date;
    }
  | { device: Device; status: "FAILED"; errorCode: string };

export type AuditOutcomeWrite = {
  status: AuditStatus;
  sourceVersion: string | null;
  completedAt: Date;
  results: DeviceResultWrite[];
};

const deviceResultSelect = {
  device: true,
  status: true,
  errorCode: true,
  performanceScore: true,
  accessibilityScore: true,
  bestPracticesScore: true,
  seoScore: true,
  firstContentfulPaintMs: true,
  largestContentfulPaintMs: true,
  totalBlockingTimeMs: true,
  speedIndexMs: true,
  cumulativeLayoutShift: true,
  findings: true,
  fetchedAt: true,
} satisfies Prisma.AuditResultSelect;

const auditRecordSelect = {
  id: true,
  url: true,
  hostname: true,
  status: true,
  sourceVersion: true,
  createdAt: true,
  completedAt: true,
  aiStatus: true,
  aiErrorCode: true,
  aiSummary: true,
  aiRecommendations: true,
  aiModel: true,
  aiGeneratedAt: true,
  results: { select: deviceResultSelect },
} satisfies Prisma.AuditSelect;

type AuditRow = Prisma.AuditGetPayload<{ select: typeof auditRecordSelect }>;

/** Audit row with JSON columns already parsed through Zod. */
export type AuditRecord = Omit<AuditRow, "results" | "aiRecommendations"> & {
  aiRecommendations: Recommendation[];
  results: (Omit<AuditRow["results"][number], "findings"> & { findings: Finding[] })[];
};

function toResultData(result: DeviceResultWrite) {
  if (result.status === "FAILED") {
    return { device: result.device, status: result.status, errorCode: result.errorCode };
  }
  return {
    device: result.device,
    status: result.status,
    errorCode: null,
    performanceScore: result.scores.performance,
    accessibilityScore: result.scores.accessibility,
    bestPracticesScore: result.scores.bestPractices,
    seoScore: result.scores.seo,
    firstContentfulPaintMs: result.metrics.firstContentfulPaintMs,
    largestContentfulPaintMs: result.metrics.largestContentfulPaintMs,
    totalBlockingTimeMs: result.metrics.totalBlockingTimeMs,
    speedIndexMs: result.metrics.speedIndexMs,
    cumulativeLayoutShift: result.metrics.cumulativeLayoutShift,
    findings: result.findings,
    raw: result.raw,
    fetchedAt: result.fetchedAt,
  } satisfies Omit<Prisma.AuditResultCreateManyInput, "auditId">;
}

export async function createPendingAudit(data: {
  url: string;
  hostname: string;
  requesterHash: string;
}): Promise<{ id: string }> {
  return prisma.audit.create({ data, select: { id: true } });
}

/** Saves every device result and the audit summary together: both or nothing. */
export async function saveAuditOutcome(auditId: string, outcome: AuditOutcomeWrite): Promise<void> {
  await prisma.$transaction([
    prisma.auditResult.createMany({
      data: outcome.results.map((result) => ({ auditId, ...toResultData(result) })),
    }),
    prisma.audit.update({
      where: { id: auditId },
      data: {
        status: outcome.status,
        sourceVersion: outcome.sourceVersion,
        completedAt: outcome.completedAt,
      },
      select: { id: true },
    }),
  ]);
}

export async function findAuditRecord(auditId: string): Promise<AuditRecord | null> {
  const row = await prisma.audit.findUnique({ where: { id: auditId }, select: auditRecordSelect });
  if (!row) return null;

  return {
    ...row,
    aiRecommendations:
      row.aiRecommendations === null ? [] : recommendationsSchema.parse(row.aiRecommendations),
    results: row.results.map((result) => ({
      ...result,
      findings: result.findings === null ? [] : findingsSchema.parse(result.findings),
    })),
  };
}

const auditListSelect = {
  id: true,
  url: true,
  hostname: true,
  status: true,
  aiStatus: true,
  createdAt: true,
  results: { select: { device: true, status: true, performanceScore: true } },
  _count: { select: { leads: true } },
} satisfies Prisma.AuditSelect;

export type AuditListRow = Prisma.AuditGetPayload<{ select: typeof auditListSelect }>;

export async function findAuditPage(params: {
  q?: string;
  skip: number;
  take: number;
}): Promise<{ rows: AuditListRow[]; total: number }> {
  const where: Prisma.AuditWhereInput = params.q
    ? {
        OR: [
          { hostname: { contains: params.q, mode: "insensitive" } },
          { url: { contains: params.q, mode: "insensitive" } },
        ],
      }
    : {};

  const [rows, total] = await prisma.$transaction([
    prisma.audit.findMany({
      where,
      select: auditListSelect,
      orderBy: { createdAt: "desc" },
      skip: params.skip,
      take: params.take,
    }),
    prisma.audit.count({ where }),
  ]);
  return { rows, total };
}
