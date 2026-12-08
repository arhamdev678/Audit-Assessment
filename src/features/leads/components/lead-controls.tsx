import { LeadFieldControl } from "@/features/leads/components/lead-field-control";
import {
  LEAD_STATUS_LABELS,
  LEAD_STATUS_ORDER,
  type LeadStatus,
  type TeamMember,
} from "@/features/leads/leads.types";

const STATUS_OPTIONS = LEAD_STATUS_ORDER.map((status) => ({
  value: status,
  label: LEAD_STATUS_LABELS[status],
}));

export function LeadStatusControl({ leadId, status }: { leadId: string; status: LeadStatus }) {
  return (
    <LeadFieldControl
      leadId={leadId}
      field="status"
      label="Lead status"
      options={STATUS_OPTIONS}
      initialValue={status}
      saveLabel="Update"
    />
  );
}

type LeadAssignControlProps = { leadId: string; assignedToId: string | null; team: TeamMember[] };

/** Render only for ADMIN (the API enforces this too). */
export function LeadAssignControl({ leadId, assignedToId, team }: LeadAssignControlProps) {
  const options = [
    { value: "", label: "Unassigned" },
    ...team.map((member) => ({ value: member.id, label: member.name })),
  ];
  return (
    <LeadFieldControl
      leadId={leadId}
      field="assignedToId"
      label="Assigned to"
      options={options}
      initialValue={assignedToId ?? ""}
      saveLabel="Assign"
    />
  );
}
