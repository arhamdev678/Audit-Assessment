import "server-only";
import { DEVICE_ORDER } from "@/features/audit/audit.constants";
import type {
  AuditContactInput,
  AuditListFilters,
  CreateAuditInput,
} from "@/features/audit/audit.schema";
import type {
  AuditListItem,
  AuditView,
  CreateAuditResult,
  Device,
} from "@/features/audit/audit.types";
import {
  createPendingAudit,
  findAuditPage,
  findAuditRecord,
  saveAuditOutcome,
  type DeviceResultWrite,
} from "@/features/audit/server/audit.repository";
import {
  mostSpecificDeviceError,
  summariseAuditStatus,
  toAuditListItem,
  toAuditView,
  toDeviceErrorCode,
} from "@/features/audit/server/audit.mapper";
import {
  fetchPageSpeedReport,
  type PageSpeedStrategy,
} from "@/features/audit/server/pagespeed.client";
import {
  parsePageSpeedReport,
  type ParsedPageSpeedReport,
} from "@/features/audit/server/pagespeed.parser";
import { createLeadFromAudit } from "@/features/leads/server/leads.service";
import type { Paginated } from "@/lib/api-types";
import { AppError, isAppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { hashIdentifier } from "@/lib/rate-limit";
import { assertPublicUrl, type SafePublicUrl } from "@/lib/security/url-guard";

const STRATEGY_BY_DEVICE = {
  MOBILE: "mobile",
  DESKTOP: "desktop",
} as const satisfies Record<Device, PageSpeedStrategy>;

type DeviceRun =
  | { device: Device; status: "SUCCESS"; report: ParsedPageSpeedReport }
  | { device: Device; status: "FAILED"; error: AppError };

async function runDevice(url: SafePublicUrl, device: Device): Promise<ParsedPageSpeedReport> {
  const body = await fetchPageSpeedReport(url, STRATEGY_BY_DEVICE[device]);
  return parsePageSpeedReport(body);
}

/** Any non-AppError (a bug, an unexpected shape) is reported as a generic PageSpeed failure. */
function toAppError(reason: unknown): AppError {
  if (isAppError(reason)) return reason;
  return new AppError("PAGESPEED_FAILED", undefined, { cause: reason });
}

async function runAllDevices(url: SafePublicUrl, auditId: string): Promise<DeviceRun[]> {
  // Mobile and desktop are independent: run in parallel and settle each run on its own
  // (Promise.allSettled semantics, tagged with its device), so one failure never loses the other.
  return Promise.all(
    DEVICE_ORDER.map((device) =>
      runDevice(url, device).then(
        (report): DeviceRun => ({ device, status: "SUCCESS", report }),
        (reason: unknown): DeviceRun => {
          const error = toAppError(reason);
          logger.warn("audit.device_failed", { auditId, device, code: error.code, error });
          return { device, status: "FAILED", error };
        },
      ),
    ),
  );
}

function toResultWrite(run: DeviceRun, now: Date): DeviceResultWrite {
  if (run.status === "FAILED") {
    return { device: run.device, status: "FAILED", errorCode: toDeviceErrorCode(run.error.code) };
  }
  const { report } = run;
  return {
    device: run.device,
    status: "SUCCESS",
    scores: report.scores,
    metrics: report.metrics,
    findings: report.findings,
    raw: report.raw,
    fetchedAt: report.fetchedAt ? new Date(report.fetchedAt) : now,
  };
}

/** Lead creation is optional for the audit: a failure is logged and the audit still succeeds. */
async function createLeadSafely(
  auditId: string,
  contact: AuditContactInput,
): Promise<string | null> {
  try {
    return await createLeadFromAudit(auditId, contact);
  } catch (error) {
    logger.error("audit.lead_creation_failed", { auditId, error });
    return null;
  }
}

/**
 * Guards the URL (SSRF), runs PageSpeed for MOBILE + DESKTOP in parallel, saves each result
 * (partial results kept), sets Audit.status, and creates a lead if contact details were given.
 * Does NOT run the AI step (the client calls POST /api/audits/[id]/recommendations next).
 * When both devices fail, the FAILED audit row is kept, no lead is created, and the most
 * specific error is thrown.
 * @throws AppError INVALID_URL | BLOCKED_URL | SITE_UNREACHABLE | PAGESPEED_QUOTA | PAGESPEED_TIMEOUT | PAGESPEED_FAILED
 *   (only when BOTH devices fail; one failure still returns the audit as PARTIAL)
 */
export async function createAudit(
  input: CreateAuditInput,
  ctx: { requesterIp: string },
): Promise<CreateAuditResult> {
  const url = await assertPublicUrl(input.url);
  const { id: auditId } = await createPendingAudit({
    url,
    hostname: new URL(url).hostname,
    requesterHash: hashIdentifier(ctx.requesterIp),
  });

  const startedAt = Date.now();
  const runs = await runAllDevices(url, auditId);
  const status = summariseAuditStatus(runs.map((run) => run.status === "SUCCESS"));
  const firstSuccess = runs.find((run) => run.status === "SUCCESS");
  const now = new Date();

  await saveAuditOutcome(auditId, {
    status,
    sourceVersion: firstSuccess?.report.sourceVersion ?? null,
    completedAt: now,
    results: runs.map((run) => toResultWrite(run, now)),
  });
  logger.info("audit.completed", { auditId, status, durationMs: Date.now() - startedAt });

  if (status === "FAILED") {
    const errors = runs.flatMap((run) => (run.status === "FAILED" ? [run.error] : []));
    const code = mostSpecificDeviceError(errors.map((error) => error.code));
    throw errors.find((error) => error.code === code) ?? new AppError(code);
  }

  const leadId = input.contact ? await createLeadSafely(auditId, input.contact) : null;
  return { auditId, status, leadId };
}

/** Public results view. Returns null when the id does not exist. */
export async function findAuditView(auditId: string): Promise<AuditView | null> {
  const record = await findAuditRecord(auditId);
  return record ? toAuditView(record) : null;
}

/** Admin audits list, newest first. `q` searches hostname/url. */
export async function listAudits(filters: AuditListFilters): Promise<Paginated<AuditListItem>> {
  const { rows, total } = await findAuditPage({
    q: filters.q || undefined,
    skip: (filters.page - 1) * filters.pageSize,
    take: filters.pageSize,
  });
  return {
    items: rows.map(toAuditListItem),
    page: filters.page,
    pageSize: filters.pageSize,
    total,
    totalPages: Math.ceil(total / filters.pageSize),
  };
}
