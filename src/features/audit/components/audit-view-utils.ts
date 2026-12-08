// Pure helpers over AuditView used by the results page and admin screens.
import type { AuditView, DeviceResultView, Finding } from "@/features/audit/audit.types";
import { messageForCode } from "@/lib/errors";

/** True when at least one device was measured (needed for the PDF and the AI step). */
export function hasMeasuredData(audit: Pick<AuditView, "results">): boolean {
  return audit.results.some((result) => result.status === "SUCCESS");
}

/** Lighthouse finding id → title, so AI recommendations can name the findings they cite. */
export function buildFindingTitleMap(results: DeviceResultView[]): Record<string, string> {
  const titles: Record<string, string> = {};
  for (const result of results) {
    for (const finding of result.findings) titles[finding.id] ??= finding.title;
  }
  return titles;
}

/** Safe reason for a failed device run. */
export function failureReason(result: DeviceResultView): string {
  return result.errorMessage ?? messageForCode(result.errorCode);
}

const SEVERITY_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2, INFO: 3 } as const;

/** Highest-severity findings across devices, each id once. */
export function topFindings(results: DeviceResultView[], limit: number): Finding[] {
  const seen = new Set<string>();
  const unique: Finding[] = [];
  for (const finding of results.flatMap((result) => result.findings)) {
    if (seen.has(finding.id)) continue;
    seen.add(finding.id);
    unique.push(finding);
  }
  return unique
    .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity])
    .slice(0, limit);
}
