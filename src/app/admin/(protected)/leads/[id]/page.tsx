import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { AuditSnapshot } from "@/features/audit/components/audit-snapshot";
import { getSession, listTeamMembers } from "@/features/auth/server/auth.service";
import { LeadContactCard } from "@/features/leads/components/lead-contact-card";
import { LeadAssignControl, LeadStatusControl } from "@/features/leads/components/lead-controls";
import { LeadDetailSkeleton } from "@/features/leads/components/lead-detail-skeleton";
import { LeadStatusBadge } from "@/features/leads/components/lead-status-badge";
import { NotesPanel } from "@/features/leads/components/notes-panel";
import { getLeadDetail } from "@/features/leads/server/leads.service";
import { CreateProposalPanel } from "@/features/proposals/components/create-proposal-panel";
import { LeadProposalsList } from "@/features/proposals/components/lead-proposals-list";

export const metadata: Metadata = { title: "Lead — NEXORA AI" };

export default function LeadDetailPage({ params }: PageProps<"/admin/leads/[id]">) {
  return (
    <Suspense fallback={<LeadDetailSkeleton />}>
      <LeadDetailData params={params} />
    </Suspense>
  );
}

async function LeadDetailData({ params }: Pick<PageProps<"/admin/leads/[id]">, "params">) {
  const { id } = await params;
  const [lead, session] = await Promise.all([getLeadDetail(id), getSession()]);
  if (!lead) notFound();
  const isAdmin = session?.role === "ADMIN";
  const team = isAdmin ? await listTeamMembers() : [];

  return (
    <>
      <PageHeader
        eyebrow={
          <Link
            href="/admin/leads"
            className="inline-flex items-center gap-1 font-medium text-brand-teal-dark hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            All leads
          </Link>
        }
        title={<span className="break-words">{lead.name ?? lead.email}</span>}
        description={lead.businessName ?? undefined}
        actions={<LeadStatusBadge status={lead.status} />}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <AuditSnapshot audit={lead.audit} />
          <Card>
            <CardHeader
              title="Proposals"
              description="Every price and timeline in a proposal is an estimate."
            />
            <CardBody className="space-y-6">
              <LeadProposalsList proposals={lead.proposals} />
              <div className="border-t border-slate-200 pt-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">
                  New proposal from findings
                </h3>
                <CreateProposalPanel leadId={lead.id} results={lead.audit?.results ?? []} />
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Notes" />
            <CardBody>
              <NotesPanel leadId={lead.id} initialNotes={lead.notes} />
            </CardBody>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Manage lead" />
            <CardBody className="space-y-4">
              <LeadStatusControl leadId={lead.id} status={lead.status} />
              {isAdmin ? (
                <LeadAssignControl
                  leadId={lead.id}
                  assignedToId={lead.assignedTo?.id ?? null}
                  team={team}
                />
              ) : (
                <p className="text-sm text-slate-600">
                  Assigned to:{" "}
                  <span className="font-medium text-slate-900">
                    {lead.assignedTo?.name ?? "Unassigned"}
                  </span>
                </p>
              )}
            </CardBody>
          </Card>
          <LeadContactCard lead={lead} />
        </div>
      </div>
    </>
  );
}
