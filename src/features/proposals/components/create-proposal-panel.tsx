"use client";

import { FilePlus2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DEVICE_LABELS } from "@/features/audit/audit.constants";
import type { DeviceResultView, Severity } from "@/features/audit/audit.types";
import type { FindingRef } from "@/features/proposals/proposals.schema";
import { apiRequest } from "@/lib/api-client";
import type { ApiFailure } from "@/lib/api-types";
import { pluralize } from "@/lib/utils";

/** Same limit as createProposalSchema.findings.max(). */
const MAX_SELECTED = 50;
const SEVERITY_ORDER = ["HIGH", "MEDIUM", "LOW", "INFO"] as const satisfies readonly Severity[];
const SEVERITY_META = {
  HIGH: { label: "High impact", tone: "danger" },
  MEDIUM: { label: "Medium impact", tone: "warning" },
  LOW: { label: "Low impact", tone: "info" },
  INFO: { label: "Info", tone: "neutral" },
} as const satisfies Record<Severity, { label: string; tone: BadgeTone }>;

type CreateProposalPanelProps = {
  leadId: string;
  /** The linked audit's device results ([] when there is no audit). */
  results: DeviceResultView[];
};

const refKey = (ref: FindingRef) => `${ref.device}:${ref.id}`;

/** Pick measured findings, then create a proposal draft and open it in the editor. */
export function CreateProposalPanel({ leadId, results }: CreateProposalPanelProps) {
  const router = useRouter();
  const [selected, setSelected] = useState<FindingRef[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<ApiFailure["error"] | null>(null);
  const selectedKeys = new Set(selected.map(refKey));
  const measured = results.filter((result) => result.findings.length > 0);
  const isAtLimit = selected.length >= MAX_SELECTED;

  function toggle(ref: FindingRef, isChecked: boolean) {
    setSelected((current) =>
      isChecked ? [...current, ref] : current.filter((item) => refKey(item) !== refKey(ref)),
    );
  }

  function selectHighImpact() {
    const high = measured.flatMap((result) =>
      result.findings
        .filter((finding) => finding.severity === "HIGH")
        .map((finding) => ({ device: result.device, id: finding.id })),
    );
    setSelected(high.slice(0, MAX_SELECTED));
  }

  async function handleCreate() {
    setIsCreating(true);
    setError(null);
    const response = await apiRequest<{ id: string }>("/api/admin/proposals", {
      method: "POST",
      body: { leadId, findings: selected },
    });
    if (response.ok) {
      router.push(`/admin/proposals/${response.data.id}`);
      return;
    }
    setIsCreating(false);
    setError(response.error);
  }

  return (
    <div className="space-y-4">
      {measured.length === 0 ? (
        <p className="text-sm text-slate-600">
          There are no measured findings to pick from. You can still start an empty draft.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-700" aria-live="polite">
              {pluralize(selected.length, "finding")} selected
              {isAtLimit ? ` (maximum ${MAX_SELECTED})` : ""}
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={selectHighImpact}>
                Select high impact
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelected([])}
                disabled={selected.length === 0}
              >
                Clear
              </Button>
            </div>
          </div>
          <div
            role="region"
            aria-label="Findings to include"
            tabIndex={0}
            className="max-h-96 space-y-5 overflow-y-auto rounded-lg border border-slate-200 p-4"
          >
            {measured.map((result) => (
              <fieldset key={result.device}>
                <legend className="text-sm font-semibold text-slate-900">
                  {DEVICE_LABELS[result.device]}
                </legend>
                {SEVERITY_ORDER.map((severity) => {
                  const findings = result.findings.filter(
                    (finding) => finding.severity === severity,
                  );
                  if (findings.length === 0) return null;
                  return (
                    <div key={severity} className="mt-3">
                      <Badge tone={SEVERITY_META[severity].tone}>
                        {SEVERITY_META[severity].label}
                      </Badge>
                      <ul className="mt-2 space-y-1.5">
                        {findings.map((finding) => {
                          const ref = { device: result.device, id: finding.id };
                          const inputId = `pick-${result.device}-${finding.id}`;
                          const isChecked = selectedKeys.has(refKey(ref));
                          return (
                            <li key={finding.id} className="flex items-start gap-2.5">
                              <input
                                id={inputId}
                                type="checkbox"
                                checked={isChecked}
                                disabled={!isChecked && isAtLimit}
                                onChange={(event) => toggle(ref, event.target.checked)}
                                className="mt-0.5 size-4 shrink-0 accent-brand-teal-dark"
                              />
                              <label htmlFor={inputId} className="text-sm text-slate-800">
                                {finding.title}
                                {finding.displayValue ? (
                                  <span className="text-slate-600"> · {finding.displayValue}</span>
                                ) : null}
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </fieldset>
            ))}
          </div>
        </>
      )}
      {error ? (
        <Alert variant="error" title="The draft wasn't created">
          {error.message}
        </Alert>
      ) : null}
      <Button onClick={handleCreate} isLoading={isCreating}>
        {isCreating ? null : <FilePlus2 aria-hidden="true" className="size-4" />}
        {isCreating ? "Creating draft…" : "Create proposal draft"}
      </Button>
    </div>
  );
}
