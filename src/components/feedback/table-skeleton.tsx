import { Skeleton } from "@/components/ui/skeleton";

type TableSkeletonProps = { rows?: number; label?: string };

/** Placeholder for list screens (filters + table rows). */
export function TableSkeleton({ rows = 6, label = "Loading list…" }: TableSkeletonProps) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">{label}</span>
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-10 w-full max-w-sm" />
        <Skeleton className="h-10 w-24" />
      </div>
      <div className="space-y-px overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Skeleton className="h-11 rounded-none" />
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex gap-4 px-4 py-4">
            <Skeleton className="h-4 flex-[2]" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
