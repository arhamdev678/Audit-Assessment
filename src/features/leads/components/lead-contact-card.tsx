import { Card, CardBody, CardHeader } from "@/components/ui/card";
import type { LeadDetail } from "@/features/leads/leads.types";
import { formatDateTime, NOT_AVAILABLE } from "@/lib/format";

export function LeadContactCard({ lead }: { lead: LeadDetail }) {
  const rows = [
    { label: "Name", value: lead.name ?? "Not given" },
    { label: "Business", value: lead.businessName ?? "Not given" },
    { label: "Received", value: formatDateTime(lead.createdAt) },
    { label: "Consent given", value: formatDateTime(lead.consentAt) },
    { label: "Status changed", value: formatDateTime(lead.statusChangedAt) },
  ];
  return (
    <Card>
      <CardHeader title="Contact" />
      <CardBody>
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-slate-600">Email</dt>
            <dd>
              <a
                href={`mailto:${lead.email}`}
                className="font-medium break-all text-brand-teal-dark underline underline-offset-2"
              >
                {lead.email}
              </a>
            </dd>
          </div>
          {rows.map((row) => (
            <div key={row.label}>
              <dt className="text-slate-600">{row.label}</dt>
              <dd className="font-medium text-slate-900">{row.value || NOT_AVAILABLE}</dd>
            </div>
          ))}
          <div>
            <dt className="text-slate-600">Message</dt>
            <dd className="whitespace-pre-line text-slate-800">{lead.message ?? "No message."}</dd>
          </div>
        </dl>
      </CardBody>
    </Card>
  );
}
