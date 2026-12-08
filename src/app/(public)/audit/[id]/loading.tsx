import { AuditResultsSkeleton } from "@/features/audit/components/audit-results-skeleton";

export default function AuditLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <AuditResultsSkeleton />
    </div>
  );
}
