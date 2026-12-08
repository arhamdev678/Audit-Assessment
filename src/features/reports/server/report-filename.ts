import "server-only";

const MAX_SLUG_LENGTH = 50;
const FALLBACK_SLUG = "report";

/** "Website Speed Fix — ACME Ltd." → "website-speed-fix-acme-ltd". Safe inside a quoted header value. */
export function toFileSlug(text: string): string {
  const slug = text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/[-.]+$/g, "");
  return slug || FALLBACK_SLUG;
}

/** ISO timestamp → "yyyy-mm-dd" (UTC). */
function toDateStamp(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

/** nexora-audit-<hostname>-<yyyy-mm-dd>.pdf */
export function auditReportFilename(hostname: string, createdAtIso: string): string {
  return `nexora-audit-${toFileSlug(hostname)}-${toDateStamp(createdAtIso)}.pdf`;
}

/** nexora-proposal-<slug>-<yyyy-mm-dd>.pdf */
export function proposalReportFilename(title: string, issuedAtIso: string): string {
  return `nexora-proposal-${toFileSlug(title)}-${toDateStamp(issuedAtIso)}.pdf`;
}
