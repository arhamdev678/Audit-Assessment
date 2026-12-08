import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { Priority, Recommendation } from "@/features/recommendations/recommendations.types";
import { cn } from "@/lib/utils";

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

/** One AI suggestion. All text is rendered as plain text (never HTML). */
export function RecommendationCard({ recommendation, findingTitles }: RecommendationCardProps) {
  const meta = PRIORITY_META[recommendation.priority];
  return (
    <article
      className={cn(
        "h-full rounded-xl border border-l-4 border-slate-200 bg-white p-4",
        meta.border,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="min-w-0 flex-1 text-base font-semibold text-slate-900">
          {recommendation.title}
        </h4>
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </div>
      <dl className="mt-3 space-y-3 text-sm">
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
    </article>
  );
}
