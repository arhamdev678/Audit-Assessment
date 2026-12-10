import { BarChart3, FileSearch, Inbox, Sparkle, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import type { DashboardStats } from "@/features/analytics/analytics.types";
import { LEAD_STATUS_LABELS, LEAD_STATUS_ORDER } from "@/features/leads/leads.types";

type DashboardOverviewProps = {
  stats: DashboardStats;
  /** Recent leads table (leads feature), composed by the page. */
  recentLeads: ReactNode;
};

const PERCENT = 100;

function StatCard({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <Card className="p-5">
      <dt className="flex items-start justify-between gap-3 text-sm font-medium text-slate-600">
        {label}
        <span aria-hidden="true" className="rounded-lg bg-brand-ivory p-2 text-brand-gold-dark">
          {icon}
        </span>
      </dt>
      <dd className="mt-1 text-3xl font-semibold text-slate-900 tabular-nums">
        {value.toLocaleString("en-GB")}
      </dd>
    </Card>
  );
}

function LeadPipeline({ stats }: { stats: DashboardStats }) {
  return (
    <ul className="space-y-4">
      {LEAD_STATUS_ORDER.map((status) => {
        const count = stats.leadsByStatus[status];
        const percent = stats.totalLeads > 0 ? Math.round((count / stats.totalLeads) * PERCENT) : 0;
        return (
          <li key={status}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <Link
                href={`/admin/leads?status=${status}`}
                className="font-medium text-slate-800 underline-offset-2 hover:text-brand-gold-dark hover:underline"
              >
                {LEAD_STATUS_LABELS[status]}
              </Link>
              <span className="text-slate-700 tabular-nums">
                {count} <span className="text-slate-500">({percent}%)</span>
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"
            >
              <div className="h-full rounded-full bg-brand-gold" style={{ width: `${percent}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function DashboardOverview({ stats, recentLeads }: DashboardOverviewProps) {
  if (stats.totalAudits === 0 && stats.totalLeads === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="size-6" />}
        title="No audits or leads yet"
        description="Numbers appear here once visitors start running audits on the public site."
        action={
          <Link href="/" className={buttonClasses()}>
            Open the public audit page
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total audits"
          value={stats.totalAudits}
          icon={<FileSearch className="size-5" />}
        />
        <StatCard
          label="Audits, last 7 days"
          value={stats.auditsLast7Days}
          icon={<Sparkle className="size-5" />}
        />
        <StatCard
          label="Total leads"
          value={stats.totalLeads}
          icon={<Users className="size-5" />}
        />
        <StatCard label="New leads" value={stats.newLeads} icon={<Inbox className="size-5" />} />
      </dl>
      <div className="grid gap-6 xl:grid-cols-[1fr_2fr]">
        <Card>
          <CardHeader title="Lead pipeline" description="Leads by status, out of all leads." />
          <CardBody>
            {stats.totalLeads === 0 ? (
              <p className="text-sm text-slate-600">No leads yet.</p>
            ) : (
              <LeadPipeline stats={stats} />
            )}
          </CardBody>
        </Card>
        <section aria-labelledby="recent-leads" className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="recent-leads" className="text-base font-semibold text-slate-900">
              Recent leads
            </h2>
            <Link
              href="/admin/leads"
              className="text-sm font-medium text-brand-gold-dark underline underline-offset-2"
            >
              View all leads
            </Link>
          </div>
          {stats.recentLeads.length === 0 ? (
            <EmptyState
              as="h3"
              title="No leads yet"
              description="Follow-up requests will show up here."
            />
          ) : (
            recentLeads
          )}
        </section>
      </div>
    </div>
  );
}
