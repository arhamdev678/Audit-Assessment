import { ChevronDown } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { Priority, Recommendation } from "@/features/recommendations/recommendations.types";
import { cn, pluralize } from "@/lib/utils";

const PRIORITY_META = {
  HIGH: { label: "High priority", tone: "danger", border: "border-l-red-600" },
  MEDIUM: { label: "Medium priority", tone: "warning", border: "border-l-amber-500" },
  LOW: { label: "Low priority", tone: "info", border: "border-l-sky-600" },
} as const satisfies Record<Priority, { label: string; tone: BadgeTone; border: string }>;

type RecommendationCardProps = {
  recommendation: Recommendation;
  /** Titles of the measured findings this suggestion is based on. */
  findingTitles: string[];
};

/**
 * One AI suggestion as a compact box: title, priority and a one-line hint. Clicking it opens the
 * full details (native <details>: keyboard accessible, no JavaScript). All text is plain text.
 */
export function RecommendationCard({ recommendation, findingTitles }: RecommendationCardProps) {
  const meta = PRIORITY_META[recommendation.priority];
  return (
    <details
      className={cn(
        "group rounded-xl border border-l-4 border-slate-200 bg-white transition-shadow open:shadow-md hover:shadow-sm",
        meta.border,
      )}
    >
      <summary className="flex cursor-pointer list-none items-start gap-3 rounded-xl p-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-slate-900">
            {recommendation.title}
          </span>
          <span className="mt-1 block text-xs text-slate-600 group-open:hidden">
            {findingTitles.length > 0
              ? `Based on ${pluralize(findingTitles.length, "measured finding")} · click to see what to do`
              : "Click to see what to do"}
          </span>
        </span>
        <Badge tone={meta.tone}>{meta.label}</Badge>
        <ChevronDown
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180"
        />
      </summary>
      <dl className="space-y-3 border-t border-slate-100 px-4 pt-3 pb-4 text-sm">
        <div>
          <dt className="font-medium text-slate-900">What to do</dt>
          <dd className="mt-0.5 leading-relaxed text-slate-700">{recommendation.action}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-900">Why it matters</dt>
          <dd className="mt-0.5 leading-relaxed text-slate-700">{recommendation.reason}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-900">Business benefit</dt>
          <dd className="mt-0.5 leading-relaxed text-slate-700">
            {recommendation.businessBenefit}
          </dd>
        </div>
        {findingTitles.length > 0 ? (
          <div>
            <dt className="font-medium text-slate-900">Based on measured findings</dt>
            <dd className="mt-1">
              <ul className="flex flex-wrap gap-1.5">
                {findingTitles.map((title) => (
                  <li
                    key={title}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                  >
                    {title}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ) : null}
      </dl>
    </details>
  );
}
