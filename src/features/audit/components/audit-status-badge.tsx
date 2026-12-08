import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { AuditStatus, Severity, StepStatus } from "@/features/audit/audit.types";

const AUDIT_STATUS_META = {
  PENDING: { label: "In progress", tone: "info" },
  COMPLETED: { label: "Completed", tone: "success" },
  PARTIAL: { label: "Partial results", tone: "warning" },
  FAILED: { label: "Failed", tone: "danger" },
} as const satisfies Record<AuditStatus, { label: string; tone: BadgeTone }>;

const STEP_STATUS_META = {
  PENDING: { label: "Pending", tone: "neutral" },
  SUCCESS: { label: "Ready", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
} as const satisfies Record<StepStatus, { label: string; tone: BadgeTone }>;

export const SEVERITY_META = {
  HIGH: { label: "High impact", tone: "danger" },
  MEDIUM: { label: "Medium impact", tone: "warning" },
  LOW: { label: "Low impact", tone: "info" },
  INFO: { label: "Info", tone: "neutral" },
} as const satisfies Record<Severity, { label: string; tone: BadgeTone }>;

export function AuditStatusBadge({ status }: { status: AuditStatus }) {
  const meta = AUDIT_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

/** Status of one step (a device run or the AI step), with an optional prefix like "AI". */
export function StepStatusBadge({ status, prefix }: { status: StepStatus; prefix?: string }) {
  const meta = STEP_STATUS_META[status];
  return (
    <Badge tone={meta.tone}>
      {prefix ? `${prefix}: ` : null}
      {meta.label}
    </Badge>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const meta = SEVERITY_META[severity];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
