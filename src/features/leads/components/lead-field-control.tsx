"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { LeadListItem } from "@/features/leads/leads.types";
import { apiRequest } from "@/lib/api-client";

type Option = { value: string; label: string };

type LeadFieldControlProps = {
  leadId: string;
  /** Which lead field this control updates. "" means "none" for the assignee. */
  field: "status" | "assignedToId";
  label: string;
  options: Option[];
  initialValue: string;
  saveLabel: string;
};

type SaveState =
  { kind: "idle" } | { kind: "saving" } | { kind: "saved" } | { kind: "error"; message: string };

/** Select + Save for one lead field. The chosen value is kept if saving fails. */
export function LeadFieldControl({
  leadId,
  field,
  label,
  options,
  initialValue,
  saveLabel,
}: LeadFieldControlProps) {
  const router = useRouter();
  const [savedValue, setSavedValue] = useState(initialValue);
  const [value, setValue] = useState(initialValue);
  const [state, setState] = useState<SaveState>({ kind: "idle" });
  const id = `lead-${field}`;
  const errorId = `${id}-error`;
  const isDirty = value !== savedValue;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isDirty) return;
    setState({ kind: "saving" });
    const body = field === "status" ? { status: value } : { assignedToId: value || null };
    const response = await apiRequest<LeadListItem>(`/api/admin/leads/${leadId}`, {
      method: "PATCH",
      body,
    });
    if (!response.ok) {
      setState({ kind: "error", message: response.error.message });
      return;
    }
    setSavedValue(value);
    setState({ kind: "saved" });
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex flex-wrap gap-2">
        <div className="min-w-0 flex-1">
          <Select
            id={id}
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setState({ kind: "idle" });
            }}
            aria-describedby={state.kind === "error" ? errorId : undefined}
            aria-invalid={state.kind === "error" ? true : undefined}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <Button
          type="submit"
          variant="secondary"
          isLoading={state.kind === "saving"}
          disabled={!isDirty}
        >
          {state.kind === "saving" ? "Saving…" : saveLabel}
        </Button>
      </div>
      <p aria-live="polite" className="min-h-5 text-sm">
        {state.kind === "saved" ? (
          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
            <Check aria-hidden="true" className="size-4" />
            Saved
          </span>
        ) : null}
      </p>
      {state.kind === "error" ? (
        <div role="alert">
          <FieldError
            id={errorId}
            message={`${state.message} Your choice is still selected.`}
            className="mt-0"
          />
        </div>
      ) : null}
    </form>
  );
}
