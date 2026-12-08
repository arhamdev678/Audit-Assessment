import { SearchX } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { buttonClasses } from "@/components/ui/button";

export default function AuditNotFound() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="sr-only">Audit not found</h1>
      <EmptyState
        icon={<SearchX className="size-6" />}
        title="We couldn't find this audit"
        description="The link may be incomplete, or the audit was removed. You can run a new free audit in about a minute."
        action={
          <Link href="/#audit" className={buttonClasses()}>
            Run a new audit
          </Link>
        }
      />
    </div>
  );
}
