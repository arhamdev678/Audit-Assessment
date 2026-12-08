import { RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ErrorStateProps = {
  title?: string;
  /** Safe, user-facing message (from the error catalog). */
  message: string;
  /**
   * Shows a Retry button. Pass it only when retrying can help — callers decide with
   * `isRetryable(code)` from `lib/errors` (shared components stay free of app logic).
   */
  onRetry?: () => void;
  /** Alternative to `onRetry` for server-rendered pages: a link that reloads the data. */
  retryHref?: string;
  retryLabel?: string;
  isRetrying?: boolean;
  /** Extra actions (e.g. "Back to leads"). */
  action?: ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
};

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  retryHref,
  retryLabel = "Try again",
  isRetrying = false,
  action,
  as: Heading = "h2",
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center rounded-xl border border-red-200 bg-white px-6 py-10 text-center",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="flex size-12 items-center justify-center rounded-full bg-red-50 text-red-700"
      >
        <TriangleAlert className="size-6" />
      </div>
      <Heading className="mt-4 text-base font-semibold text-slate-900">{title}</Heading>
      <p className="mt-1 max-w-md text-sm text-slate-700">{message}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        {onRetry ? (
          <Button onClick={onRetry} isLoading={isRetrying}>
            {isRetrying ? null : <RotateCcw aria-hidden="true" className="size-4" />}
            {retryLabel}
          </Button>
        ) : null}
        {!onRetry && retryHref ? (
          <Link href={retryHref} className={buttonClasses()}>
            <RotateCcw aria-hidden="true" className="size-4" />
            {retryLabel}
          </Link>
        ) : null}
        {action}
      </div>
    </div>
  );
}
