import { BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ATTRIBUTION } from "@/config/site";
import { formatDateTime } from "@/lib/format";

type MeasuredBadgeProps = { measuredAt: string | null; deviceLabel?: string };

/** Data-honesty label for measured values: source + date (+ device). */
export function MeasuredBadge({ measuredAt, deviceLabel }: MeasuredBadgeProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
      <Badge tone="brand" icon={<BadgeCheck aria-hidden="true" className="size-3.5" />}>
        {ATTRIBUTION.measured}
      </Badge>
      <span>
        {deviceLabel ? `${deviceLabel} · ` : null}
        <time dateTime={measuredAt ?? undefined}>{formatDateTime(measuredAt)}</time>
      </span>
    </div>
  );
}
