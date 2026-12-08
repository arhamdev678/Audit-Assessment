import { Skeleton } from "@/components/ui/skeleton";
import { TableSkeleton } from "@/components/feedback/table-skeleton";

export default function AdminLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <TableSkeleton label="Loading page…" />
    </div>
  );
}
