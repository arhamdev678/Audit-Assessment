import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { buttonClasses } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <div>
      <h1 className="sr-only">Not found</h1>
      <EmptyState
        title="We couldn't find that record"
        description="It may have been removed, or the link is wrong."
        action={
          <Link href="/admin" className={buttonClasses()}>
            Back to dashboard
          </Link>
        }
      />
    </div>
  );
}
