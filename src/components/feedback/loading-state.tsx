import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type LoadingStateProps = {
  label?: string;
  className?: string;
};

/** Centered spinner with a visible, announced label. */
export function LoadingState({ label = "Loading…", className }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-12 text-center text-slate-600",
        className,
      )}
    >
      <Spinner className="size-7 text-brand-teal" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
