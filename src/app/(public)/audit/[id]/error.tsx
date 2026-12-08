"use client";

import Link from "next/link";
import { ErrorState } from "@/components/feedback/error-state";
import { buttonClasses } from "@/components/ui/button";
import { ERROR_CATALOG } from "@/lib/errors";

type ErrorPageProps = { error: unknown; retry: () => void };

export default function AuditError({ retry }: ErrorPageProps) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
      <ErrorState
        as="h1"
        title="We couldn't load this audit"
        message={ERROR_CATALOG.INTERNAL.message}
        onRetry={retry}
        action={
          <Link href="/" className={buttonClasses({ variant: "secondary" })}>
            Back to home
          </Link>
        }
      />
    </div>
  );
}
