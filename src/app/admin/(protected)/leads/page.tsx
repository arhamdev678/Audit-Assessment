import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/feedback/table-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { LeadsListView } from "@/features/leads/components/leads-list-view";
import { leadFiltersSchema } from "@/features/leads/leads.schema";
import { listLeads } from "@/features/leads/server/leads.service";
import { flattenSearchParams } from "@/lib/utils";

export const metadata: Metadata = { title: "Leads — NEXORA AI" };

export default function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  return (
    <>
      <PageHeader title="Leads" description="Visitors who asked for a follow-up on their audit." />
      <Suspense fallback={<TableSkeleton label="Loading leads…" />}>
        <LeadsData searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function LeadsData({ searchParams }: Pick<PageProps<"/admin/leads">, "searchParams">) {
  const parsed = leadFiltersSchema.safeParse(flattenSearchParams(await searchParams));
  // Bad query values (e.g. an unknown status) fall back to the unfiltered first page.
  const filters = parsed.success ? parsed.data : leadFiltersSchema.parse({});
  const result = await listLeads(filters);
  return <LeadsListView result={result} filters={filters} />;
}
