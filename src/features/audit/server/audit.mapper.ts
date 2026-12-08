import "server-only";
import { DEVICE_ORDER } from "@/features/audit/audit.constants";
import type {
  AuditListItem,
  AuditStatus,
  AuditView,
  Device,
  DeviceResultView,
} from "@/features/audit/audit.types";
import type { AuditListRow, AuditRecord } from "@/features/audit/server/audit.repository";
import type { AiView } from "@/features/recommendations/recommendations.types";
import { isErrorCode, messageForCode, type ErrorCode } from "@/lib/errors";

// Pure mapping between repository records and client-safe view models. No I/O.

/** When both devices fail, the most actionable reason wins (left = most specific). */
const DEVICE_ERROR_PRECEDENCE = [
  "SITE_UNREACHABLE",
  "PAGESPEED_QUOTA",
  "PAGESPEED_TIMEOUT",
  "PAGESPEED_FAILED",
] as const satisfies readonly ErrorCode[];

type DeviceErrorCode = (typeof DEVICE_ERROR_PRECEDENCE)[number];

export function toDeviceErrorCode(code: ErrorCode): DeviceErrorCode {
  return DEVICE_ERROR_PRECEDENCE.find((candidate) => candidate === code) ?? "PAGESPEED_FAILED";
}

/** Picks the most specific device error code (SITE_UNREACHABLE > QUOTA > TIMEOUT > FAILED). */
export function mostSpecificDeviceError(codes: ErrorCode[]): DeviceErrorCode {
  const deviceCodes = new Set(codes.map(toDeviceErrorCode));
  return DEVICE_ERROR_PRECEDENCE.find((code) => deviceCodes.has(code)) ?? "PAGESPEED_FAILED";
}

/** COMPLETED when every device succeeded, FAILED when none did, PARTIAL otherwise. */
export function summariseAuditStatus(successes: boolean[]): AuditStatus {
  const successCount = successes.filter(Boolean).length;
  if (successCount === 0) return "FAILED";
  return successCount === successes.length ? "COMPLETED" : "PARTIAL";
}

function toErrorCode(code: string | null): ErrorCode | null {
  if (code === null) return null;
  return isErrorCode(code) ? code : "INTERNAL";
}

type DeviceResultRecord = AuditRecord["results"][number];

function toDeviceResultView(
  device: Device,
  result: DeviceResultRecord | undefined,
  auditStatus: AuditStatus,
): DeviceResultView {
  if (!result) {
    // No row: still running, or the run was lost (e.g. the request timed out before saving).
    const isPending = auditStatus === "PENDING";
    return {
      device,
      status: isPending ? "PENDING" : "FAILED",
      errorCode: isPending ? null : "PAGESPEED_FAILED",
      errorMessage: isPending ? null : messageForCode("PAGESPEED_FAILED"),
      scores: { performance: null, accessibility: null, bestPractices: null, seo: null },
      metrics: {
        firstContentfulPaintMs: null,
        largestContentfulPaintMs: null,
        totalBlockingTimeMs: null,
        speedIndexMs: null,
        cumulativeLayoutShift: null,
      },
      findings: [],
      fetchedAt: null,
    };
  }

  const errorCode =
    result.status === "FAILED" ? (toErrorCode(result.errorCode) ?? "PAGESPEED_FAILED") : null;
  return {
    device,
    status: result.status,
    errorCode,
    errorMessage: errorCode ? messageForCode(errorCode) : null,
    scores: {
      performance: result.performanceScore,
      accessibility: result.accessibilityScore,
      bestPractices: result.bestPracticesScore,
      seo: result.seoScore,
    },
    metrics: {
      firstContentfulPaintMs: result.firstContentfulPaintMs,
      largestContentfulPaintMs: result.largestContentfulPaintMs,
      totalBlockingTimeMs: result.totalBlockingTimeMs,
      speedIndexMs: result.speedIndexMs,
      cumulativeLayoutShift: result.cumulativeLayoutShift,
    },
    findings: result.status === "SUCCESS" ? result.findings : [],
    fetchedAt: result.fetchedAt?.toISOString() ?? null,
  };
}

function toAiView(record: AuditRecord): AiView {
  const errorCode =
    record.aiStatus === "FAILED" ? (toErrorCode(record.aiErrorCode) ?? "AI_UNAVAILABLE") : null;
  return {
    status: record.aiStatus,
    errorCode,
    errorMessage: errorCode ? messageForCode(errorCode) : null,
    summary: record.aiSummary,
    recommendations: record.aiRecommendations,
    model: record.aiModel,
    generatedAt: record.aiGeneratedAt?.toISOString() ?? null,
  };
}

export function toAuditView(record: AuditRecord): AuditView {
  return {
    id: record.id,
    url: record.url,
    hostname: record.hostname,
    status: record.status,
    sourceVersion: record.sourceVersion,
    createdAt: record.createdAt.toISOString(),
    completedAt: record.completedAt?.toISOString() ?? null,
    results: DEVICE_ORDER.map((device) =>
      toDeviceResultView(
        device,
        record.results.find((result) => result.device === device),
        record.status,
      ),
    ),
    ai: toAiView(record),
  };
}

function performanceOf(row: AuditListRow, device: Device): number | null {
  const result = row.results.find((item) => item.device === device && item.status === "SUCCESS");
  return result?.performanceScore ?? null;
}

export function toAuditListItem(row: AuditListRow): AuditListItem {
  return {
    id: row.id,
    url: row.url,
    hostname: row.hostname,
    status: row.status,
    aiStatus: row.aiStatus,
    createdAt: row.createdAt.toISOString(),
    mobilePerformance: performanceOf(row, "MOBILE"),
    desktopPerformance: performanceOf(row, "DESKTOP"),
    leadCount: row._count.leads,
  };
}
