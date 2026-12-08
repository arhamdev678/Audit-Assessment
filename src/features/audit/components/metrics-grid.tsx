import type { CoreMetrics } from "@/features/audit/audit.types";
import { formatCls, formatMs, NOT_AVAILABLE } from "@/lib/format";
import { cn } from "@/lib/utils";

const METRICS = [
  {
    key: "firstContentfulPaintMs",
    label: "First Contentful Paint",
    help: "When the first text or image appears.",
    format: formatMs,
  },
  {
    key: "largestContentfulPaintMs",
    label: "Largest Contentful Paint",
    help: "When the main content has loaded.",
    format: formatMs,
  },
  {
    key: "totalBlockingTimeMs",
    label: "Total Blocking Time",
    help: "How long the page is too busy to respond.",
    format: formatMs,
  },
  {
    key: "speedIndexMs",
    label: "Speed Index",
    help: "How quickly the page looks complete.",
    format: formatMs,
  },
  {
    key: "cumulativeLayoutShift",
    label: "Cumulative Layout Shift",
    help: "How much the layout jumps while loading (lower is better).",
    format: formatCls,
  },
] as const satisfies readonly {
  key: keyof CoreMetrics;
  label: string;
  help: string;
  format: (value: number | null) => string;
}[];

export function MetricsGrid({ metrics }: { metrics: CoreMetrics }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {METRICS.map((metric) => {
        const value = metric.format(metrics[metric.key]);
        return (
          <div key={metric.key} className="rounded-xl border border-slate-200 bg-white p-4">
            <dt className="text-xs font-medium text-slate-600">{metric.label}</dt>
            <dd
              className={cn(
                "mt-1 font-semibold tabular-nums",
                value === NOT_AVAILABLE ? "text-sm text-slate-600" : "text-2xl text-slate-900",
              )}
            >
              {value}
            </dd>
            <dd className="mt-1 text-xs text-slate-600">{metric.help}</dd>
          </div>
        );
      })}
    </dl>
  );
}
