import { Bot, ExternalLink } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ScoreBadge } from "@/components/ui/score-badge";
import { ATTRIBUTION } from "@/config/site";
import { DEVICE_LABELS, SCORE_BANDS } from "@/features/audit/audit.constants";
import type { AuditView, CategoryScores } from "@/features/audit/audit.types";
import { AuditStatusBadge, SeverityBadge } from "@/features/audit/components/audit-status-badge";
import { failureReason, topFindings } from "@/features/audit/components/audit-view-utils";
import { MeasuredBadge } from "@/features/audit/components/measured-badge";
import { formatDateTime } from "@/lib/format";

const TOP_FINDINGS_LIMIT = 5;
const SCORE_COLUMNS = [
  { key: "performance", label: "Performance" },
  { key: "accessibility", label: "Accessibility" },
  { key: "bestPractices", label: "Best practices" },
  { key: "seo", label: "SEO" },
] as const satisfies readonly { key: keyof CategoryScores; label: string }[];

/** Compact audit summary for the lead page: scores per device, top findings, AI summary. */
export function AuditSnapshot({ audit }: { audit: AuditView | null }) {
  if (!audit) {
    return (
      <Card>
        <CardHeader title="Audit" />
        <CardBody>
          <EmptyState
            as="h3"
            title="No audit linked"
            description="This lead was created without an audit."
          />
        </CardBody>
      </Card>
    );
  }

  const findings = topFindings(audit.results, TOP_FINDINGS_LIMIT);
  const measuredAt =
    audit.results.find((result) => result.fetchedAt)?.fetchedAt ?? audit.completedAt;

  return (
    <Card>
      <CardHeader
        title="Audit summary"
        description={`${audit.hostname} · ${formatDateTime(audit.createdAt)}`}
        action={
          <Link
            href={`/audit/${audit.id}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-teal-dark underline underline-offset-2"
          >
            Public report
            <ExternalLink aria-hidden="true" className="size-3.5" />
            <span className="sr-only">(opens in a new tab)</span>
          </Link>
        }
      />
      <CardBody className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <AuditStatusBadge status={audit.status} />
          <MeasuredBadge measuredAt={measuredAt} />
        </div>

        <div className="overflow-x-auto" role="region" aria-label="Scores per device" tabIndex={0}>
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="sr-only">Lighthouse scores per device</caption>
            <thead className="text-xs text-slate-600">
              <tr>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Device
                </th>
                {SCORE_COLUMNS.map((column) => (
                  <th key={column.key} scope="col" className="px-2 py-2 font-medium">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {audit.results.map((result) => (
                <tr key={result.device} className="border-t border-slate-100">
                  <th scope="row" className="py-2.5 pr-3 font-medium text-slate-900">
                    {DEVICE_LABELS[result.device]}
                    {result.status === "FAILED" ? (
                      <span className="block text-xs font-normal text-slate-600">
                        {failureReason(result)}
                      </span>
                    ) : null}
                  </th>
                  {SCORE_COLUMNS.map((column) => (
                    <td key={column.key} className="px-2 py-2.5">
                      <ScoreBadge score={result.scores[column.key]} bands={SCORE_BANDS} isCompact />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900">Top findings</h3>
          {findings.length === 0 ? (
            <p className="mt-1 text-sm text-slate-600">No findings were recorded.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {findings.map((finding) => (
                <li
                  key={finding.id}
                  className="flex flex-wrap items-center gap-2 text-sm text-slate-800"
                >
                  <SeverityBadge severity={finding.severity} />
                  {finding.title}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900">AI summary</h3>
            <Badge tone="info" icon={<Bot aria-hidden="true" className="size-3.5" />}>
              AI suggestion
            </Badge>
          </div>
          <p className="mt-2 text-sm whitespace-pre-line text-slate-800">
            {audit.ai.status === "SUCCESS" && audit.ai.summary
              ? audit.ai.summary
              : audit.ai.status === "FAILED"
                ? "AI recommendations failed for this audit. The visitor can retry on the public report."
                : "Not generated yet. They are written when the visitor opens the report."}
          </p>
          <p className="mt-2 text-xs text-sky-900">{ATTRIBUTION.ai}</p>
        </div>
      </CardBody>
    </Card>
  );
}
