import { getScoreBand, SCORE_BAND_CLASSES, SCORE_BAND_LABELS } from "@/components/ui/score-badge";
import { SCORE_BANDS } from "@/features/audit/audit.constants";
import { NOT_AVAILABLE } from "@/lib/format";
import { cn } from "@/lib/utils";

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const MAX_SCORE = 100;

type ScoreGaugeProps = { label: string; score: number | null };

/** Ring gauge for one Lighthouse category: number + band word, or "Not available". */
export function ScoreGauge({ label, score }: ScoreGaugeProps) {
  const rounded = score === null ? null : Math.round(score);
  const band = rounded === null ? null : getScoreBand(rounded, SCORE_BANDS);
  const dashOffset = rounded === null ? CIRCUMFERENCE : CIRCUMFERENCE * (1 - rounded / MAX_SCORE);

  return (
    <figure className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4 text-center">
      <div className="relative size-24 sm:size-28">
        <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            strokeWidth="8"
            className="stroke-slate-200"
          />
          {band ? (
            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className={SCORE_BAND_CLASSES[band].stroke}
            />
          ) : null}
        </svg>
        <span
          className={cn(
            "absolute inset-0 flex items-center justify-center font-semibold tabular-nums",
            band
              ? cn("text-3xl", SCORE_BAND_CLASSES[band].text)
              : "px-3 text-xs leading-tight text-slate-600",
          )}
        >
          {rounded ?? NOT_AVAILABLE}
        </span>
      </div>
      <figcaption className="mt-3 space-y-0.5">
        <span className="block text-sm font-semibold text-slate-900">{label}</span>
        <span
          className={cn(
            "block text-xs font-medium",
            band ? SCORE_BAND_CLASSES[band].text : "text-slate-600",
          )}
        >
          {band ? SCORE_BAND_LABELS[band] : "No score returned"}
        </span>
        <span className="sr-only">
          {rounded === null ? `${label}: not available` : `${label}: ${rounded} out of 100`}
        </span>
      </figcaption>
    </figure>
  );
}
