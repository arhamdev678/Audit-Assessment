"use client";

import { ErrorState } from "@/components/feedback/error-state";
import { ERROR_CATALOG } from "@/lib/errors";

type ErrorPageProps = { error: unknown; retry: () => void };

export default function AdminError({ retry }: ErrorPageProps) {
  return (
    <ErrorState
      as="h1"
      title="This page couldn't load"
      message={ERROR_CATALOG.INTERNAL.message}
      onRetry={retry}
    />
  );
}
