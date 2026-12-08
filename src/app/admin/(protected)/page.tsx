import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { DashboardOverview } from "@/features/analytics/components/dashboard-overview";
import { DashboardSkeleton } from "@/features/analytics/components/dashboard-skeleton";
import { getDashboardStats } from "@/features/analytics/server/analytics.service";
import { LeadsTable } from "@/features/leads/components/leads-table";

export const metadata: Metadata = { title: "Dashboard — NEXORA AI" };

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Audits and leads at a glance." />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardData />
      </Suspense>
    </>
  );
}

async function DashboardData() {
  const stats = await getDashboardStats();
  return (
    <DashboardOverview
      stats={stats}
      recentLeads={<LeadsTable leads={stats.recentLeads} caption="Five most recent leads" />}
    />
  );
}
