"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/feedback/error-state";
import { ERROR_CATALOG } from "@/lib/errors";

type ErrorPageProps = { error: unknown; retry: () => void };

export default function RootError({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    // Server errors arrive with a digest only (no details), so this is safe to log.
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="flex flex-1 items-center justify-center px-4 py-16">
      <ErrorState
        as="h1"
        className="w-full max-w-lg"
        message={ERROR_CATALOG.INTERNAL.message}
        onRetry={retry}
      />
    </main>
  );
}
