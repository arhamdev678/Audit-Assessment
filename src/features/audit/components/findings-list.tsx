import { ChevronDown } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { CATEGORY_LABELS } from "@/features/audit/audit.constants";
import type { Finding, FindingCategory } from "@/features/audit/audit.types";
import { SeverityBadge } from "@/features/audit/components/audit-status-badge";
import { pluralize } from "@/lib/utils";

const CATEGORY_ORDER = [
  "performance",
  "accessibility",
  "best-practices",
  "seo",
] as const satisfies readonly FindingCategory[];

type FindingsListProps = { findings: Finding[]; deviceLabel: string };

/** Findings grouped by category; descriptions are collapsible to keep the list scannable. */
export function FindingsList({ findings, deviceLabel }: FindingsListProps) {
  if (findings.length === 0) {
    return (
      <EmptyState
        as="h4"
        title="No issues flagged"
        description={`Lighthouse did not flag any issues on ${deviceLabel.toLowerCase()}. Nice work.`}
      />
    );
  }

  return (
    <div className="space-y-6">
      {CATEGORY_ORDER.map((category) => {
        const items = findings.filter((finding) => finding.category === category);
        if (items.length === 0) return null;
        return (
          <section key={category} aria-label={`${CATEGORY_LABELS[category]} issues`}>
            <h4 className="flex items-baseline gap-2 text-sm font-semibold text-slate-900">
              {CATEGORY_LABELS[category]}
              <span className="font-normal text-slate-600">{pluralize(items.length, "issue")}</span>
            </h4>
            <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {items.map((finding) => (
                <li key={finding.id}>
                  <details className="group px-4 py-3">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md [&::-webkit-details-marker]:hidden">
                      <SeverityBadge severity={finding.severity} />
                      <span className="min-w-0 flex-1 text-sm font-medium text-slate-900">
                        {finding.title}
                      </span>
                      {finding.displayValue ? (
                        <span className="text-xs text-slate-600 tabular-nums">
                          {finding.displayValue}
                        </span>
                      ) : null}
                      <ChevronDown
                        aria-hidden="true"
                        className="size-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180"
                      />
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      {finding.description}
                    </p>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
