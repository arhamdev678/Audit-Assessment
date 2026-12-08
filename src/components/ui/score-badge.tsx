import { cn } from "@/lib/utils";

export type ScoreBands = { goodFrom: number; averageFrom: number };
export type ScoreBand = "good" | "average" | "poor";

/** Lighthouse wording for each band. Shown next to every score so colour is never the only cue. */
export const SCORE_BAND_LABELS = {
  good: "Good",
  average: "Needs work",
  poor: "Poor",
} as const satisfies Record<ScoreBand, string>;

/** Full class names per band (Tailwind cannot see dynamically built names). */
export const SCORE_BAND_CLASSES = {
  good: {
    text: "text-emerald-700",
    stroke: "stroke-emerald-600",
    pill: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  },
  average: {
    text: "text-amber-700",
    stroke: "stroke-amber-500",
    pill: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  poor: {
    text: "text-red-700",
    stroke: "stroke-red-600",
    pill: "bg-red-50 text-red-800 ring-red-200",
  },
} as const satisfies Record<ScoreBand, { text: string; stroke: string; pill: string }>;

export function getScoreBand(score: number, bands: ScoreBands): ScoreBand {
  if (score >= bands.goodFrom) return "good";
  if (score >= bands.averageFrom) return "average";
  return "poor";
}

type ScoreBadgeProps = {
  score: number | null;
  bands: ScoreBands;
  /** Hide the band word in very tight spaces (the number still shows). */
  isCompact?: boolean;
  className?: string;
};

/** "92 · Good" pill, or "Not available" when the score is missing (never 0). */
export function ScoreBadge({ score, bands, isCompact = false, className }: ScoreBadgeProps) {
  if (score === null) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-slate-700 ring-1 ring-slate-300 ring-inset",
          className,
        )}
      >
        Not available
      </span>
    );
  }
  const rounded = Math.round(score);
  const band = getScoreBand(rounded, bands);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap tabular-nums ring-1 ring-inset",
        SCORE_BAND_CLASSES[band].pill,
        className,
      )}
    >
      {rounded}
      {isCompact ? (
        <span className="sr-only">{SCORE_BAND_LABELS[band]}</span>
      ) : (
        <span className="font-medium">· {SCORE_BAND_LABELS[band]}</span>
      )}
    </span>
  );
}
