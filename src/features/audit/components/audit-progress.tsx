import { Check, Circle } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/**
 * The audit is one long request (20–90 s), so progress is time-based: each step starts after
 * roughly the time it usually takes to get there. It reassures; it does not claim exact status.
 */
export const AUDIT_PROGRESS_STEPS = [
  { label: "Checking the address…", startsAtMs: 0 },
  { label: "Testing on mobile…", startsAtMs: 4_000 },
  { label: "Testing on desktop…", startsAtMs: 25_000 },
  { label: "Saving results…", startsAtMs: 55_000 },
] as const;

export function currentStepIndex(elapsedMs: number): number {
  let index = 0;
  AUDIT_PROGRESS_STEPS.forEach((step, stepIndex) => {
    if (elapsedMs >= step.startsAtMs) index = stepIndex;
  });
  return index;
}

type AuditProgressProps = { elapsedMs: number };

export function AuditProgress({ elapsedMs }: AuditProgressProps) {
  const activeIndex = currentStepIndex(elapsedMs);
  const activeLabel = AUDIT_PROGRESS_STEPS[activeIndex]?.label ?? "";
  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  return (
    <div className="rounded-xl border border-brand-ivory-dark bg-brand-ivory/60 p-4">
      <p aria-live="polite" className="sr-only">
        {activeLabel}
      </p>
      <ol className="space-y-2.5" aria-label="Audit progress">
        {AUDIT_PROGRESS_STEPS.map((step, index) => {
          const isDone = index < activeIndex;
          const isActive = index === activeIndex;
          return (
            <li
              key={step.label}
              aria-current={isActive ? "step" : undefined}
              className={cn(
                "flex items-center gap-3 text-sm",
                isActive
                  ? "font-semibold text-slate-900"
                  : isDone
                    ? "text-slate-700"
                    : "text-slate-500",
              )}
            >
              <span aria-hidden="true" className="flex size-5 items-center justify-center">
                {isDone ? (
                  <Check className="size-4 text-brand-gold-dark" />
                ) : isActive ? (
                  <Spinner className="size-4 text-brand-gold-dark" />
                ) : (
                  <Circle className="size-3 text-slate-400" />
                )}
              </span>
              {step.label}
              <span className="sr-only">
                {isDone ? "(done)" : isActive ? "(in progress)" : "(waiting)"}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-slate-600">
        Real tests take 20–90 seconds. Please keep this page open.{" "}
        <span className="tabular-nums">({elapsedSeconds}s)</span>
      </p>
    </div>
  );
}
