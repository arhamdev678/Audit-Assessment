import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/feedback/table-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { auditListFiltersSchema } from "@/features/audit/audit.schema";
import { AuditsListView } from "@/features/audit/components/audits-list-view";
import { listAudits } from "@/features/audit/server/audit.service";
import { flattenSearchParams } from "@/lib/utils";

export const metadata: Metadata = { title: "Audits — NEXORA AI" };

export default function AuditsPage({ searchParams }: PageProps<"/admin/audits">) {
  return (
    <>
      <PageHeader
        title="Audits"
        description="Every website audit run on the public site, newest first."
      />
      <Suspense fallback={<TableSkeleton label="Loading audits…" />}>
        <AuditsData searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AuditsData({ searchParams }: Pick<PageProps<"/admin/audits">, "searchParams">) {
  const parsed = auditListFiltersSchema.safeParse(flattenSearchParams(await searchParams));
  const filters = parsed.success ? parsed.data : auditListFiltersSchema.parse({});
  const result = await listAudits(filters);
  return <AuditsListView result={result} filters={filters} />;
}
