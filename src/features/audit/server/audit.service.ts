import "server-only";
import type { AuditListFilters, CreateAuditInput } from "@/features/audit/audit.schema";
import type { AuditListItem, AuditView, CreateAuditResult } from "@/features/audit/audit.types";
import type { Paginated } from "@/lib/api-types";

// CONTRACT STUB — owned by the visitor-backend agent. Keep these exact signatures.

/**
 * Guards the URL (SSRF), runs PageSpeed for MOBILE + DESKTOP in parallel, saves each result
 * (partial results kept), sets Audit.status, and creates a lead if contact details were given.
 * Does NOT run the AI step (the client calls POST /api/audits/[id]/recommendations next).
 * @throws AppError INVALID_URL | BLOCKED_URL | SITE_UNREACHABLE | PAGESPEED_QUOTA | PAGESPEED_TIMEOUT | PAGESPEED_FAILED
 *   (only when BOTH devices fail; one failure still returns the audit as PARTIAL)
 */
export async function createAudit(
  input: CreateAuditInput,
  ctx: { requesterIp: string },
): Promise<CreateAuditResult> {
  void input;
  void ctx;
  throw new Error("Not implemented: createAudit");
}

/** Public results view. Returns null when the id does not exist. */
export async function findAuditView(auditId: string): Promise<AuditView | null> {
  void auditId;
  throw new Error("Not implemented: findAuditView");
}

/** Admin audits list, newest first. `q` searches hostname/url. */
export async function listAudits(filters: AuditListFilters): Promise<Paginated<AuditListItem>> {
  void filters;
  throw new Error("Not implemented: listAudits");
}
