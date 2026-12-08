import { cn } from "@/lib/utils";

/** Grey placeholder block. Decorative: wrap groups in a LoadingState-style live region. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none", className)}
    />
  );
}
