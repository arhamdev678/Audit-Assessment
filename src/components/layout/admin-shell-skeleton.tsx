import { Skeleton } from "@/components/ui/skeleton";

/** Shown while the session is checked: same frame as AdminShell, no content. */
export function AdminShellSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-1 flex-col bg-slate-50 lg:flex-row"
    >
      <span className="sr-only">Checking your session…</span>
      <div className="h-14 bg-brand-navy lg:h-auto lg:w-64" />
      <div className="flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
