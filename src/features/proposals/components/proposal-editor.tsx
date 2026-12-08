"use client";

import { Check, Plus, Save, Send, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DownloadButton } from "@/components/ui/download-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ATTRIBUTION } from "@/config/site";
import { DEVICE_LABELS } from "@/features/audit/audit.constants";
import { ProposalItemEditor } from "@/features/proposals/components/proposal-item-editor";
import {
  buildUpdatePayload,
  draftFromView,
  draftTotalCents,
  emptyItem,
  PROPOSAL_CURRENCIES,
  type DraftErrors,
  type ItemDraft,
  type ProposalDraft,
} from "@/features/proposals/components/proposal-draft";
import { ProposalStatusBadge } from "@/features/proposals/components/proposal-status-badge";
import { StringListEditor } from "@/features/proposals/components/string-list-editor";
import type { ProposalStatus, ProposalView } from "@/features/proposals/proposals.types";
import { apiRequest } from "@/lib/api-client";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";

/** Same limits as updateProposalSchema. */
const MAX_OBJECTIVES = 20;
const MAX_ITEMS = 30;

type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: string }
  | { kind: "error"; message: string }
  | { kind: "conflict" };

type SendState =
  | { kind: "idle" }
  | { kind: "confirming" }
  | { kind: "sending" }
  | { kind: "error"; message: string };

const serialise = (draft: ProposalDraft) => JSON.stringify(draft);

export function ProposalEditor({ proposal }: { proposal: ProposalView }) {
  const router = useRouter();
  const idPrefix = useId();
  const [draft, setDraft] = useState<ProposalDraft>(() => draftFromView(proposal));
  const [savedSnapshot, setSavedSnapshot] = useState(() => serialise(draft));
  const [expectedUpdatedAt, setExpectedUpdatedAt] = useState(proposal.updatedAt);
  const [status, setStatus] = useState<ProposalStatus>(proposal.status);
  const [sentAt, setSentAt] = useState(proposal.sentAt);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  const [sendState, setSendState] = useState<SendState>({ kind: "idle" });

  const isDirty = serialise(draft) !== savedSnapshot;
  const totalCents = draftTotalCents(draft.items);
  const currencies: readonly string[] = PROPOSAL_CURRENCIES.some(
    (currency) => currency === proposal.currency,
  )
    ? PROPOSAL_CURRENCIES
    : [...PROPOSAL_CURRENCIES, proposal.currency];

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  function update<K extends keyof ProposalDraft>(key: K, value: ProposalDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    if (saveState.kind === "saved") setSaveState({ kind: "idle" });
  }

  function updateItem(index: number, item: ItemDraft) {
    update(
      "items",
      draft.items.map((current, itemIndex) => (itemIndex === index ? item : current)),
    );
  }

  function moveItem(index: number, offset: -1 | 1) {
    const target = index + offset;
    if (target < 0 || target >= draft.items.length) return;
    const items = [...draft.items];
    const [moved] = items.splice(index, 1);
    if (!moved) return;
    items.splice(target, 0, moved);
    update("items", items);
  }

  async function handleSave() {
    const submitted = draft;
    const built = buildUpdatePayload(submitted, expectedUpdatedAt);
    if (!built.ok) {
      setErrors(built.errors);
      setSaveState({
        kind: "error",
        message: "Some fields need attention. They are highlighted below.",
      });
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
      );
      return;
    }
    setErrors({});
    setSaveState({ kind: "saving" });
    const response = await apiRequest<ProposalView>(`/api/admin/proposals/${proposal.id}`, {
      method: "PUT",
      body: built.payload,
    });
    if (response.ok) {
      setSavedSnapshot(serialise(submitted));
      setExpectedUpdatedAt(response.data.updatedAt);
      setStatus(response.data.status);
      setSaveState({ kind: "saved", at: response.data.updatedAt });
      return;
    }
    if (response.error.code === "CONFLICT") {
      setSaveState({ kind: "conflict" });
      return;
    }
    const fieldErrors = response.error.fieldErrors ?? {};
    setErrors(
      Object.fromEntries(
        Object.entries(fieldErrors).flatMap(([key, list]) => (list[0] ? [[key, list[0]]] : [])),
      ),
    );
    setSaveState({
      kind: "error",
      message: `${response.error.message} Your edits are still here.`,
    });
  }

  async function handleSend() {
    setSendState({ kind: "sending" });
    const response = await apiRequest<ProposalView>(`/api/admin/proposals/${proposal.id}/send`, {
      method: "POST",
    });
    if (!response.ok) {
      setSendState({ kind: "error", message: response.error.message });
      return;
    }
    setStatus(response.data.status);
    setSentAt(response.data.sentAt);
    setExpectedUpdatedAt(response.data.updatedAt);
    setSendState({ kind: "idle" });
  }

  const saveButton = (
    <Button
      onClick={handleSave}
      isLoading={saveState.kind === "saving"}
      disabled={!isDirty && saveState.kind !== "error"}
    >
      {saveState.kind === "saving" ? null : <Save aria-hidden="true" className="size-4" />}
      {saveState.kind === "saving" ? "Saving…" : "Save changes"}
    </Button>
  );

  const saveStatusText =
    saveState.kind === "saving"
      ? "Saving…"
      : saveState.kind === "saved" && !isDirty
        ? `Saved ${formatDateTime(saveState.at)}`
        : isDirty
          ? "Unsaved changes"
          : "All changes saved";

  return (
    <div className="grid gap-6 pb-24 lg:grid-cols-[minmax(0,1fr)_20rem] lg:pb-0">
      <div className="space-y-6">
        {saveState.kind === "conflict" ? (
          <Alert
            variant="warning"
            title="This proposal was changed elsewhere"
            action={
              <Button size="sm" variant="secondary" onClick={() => router.refresh()}>
                Reload latest version
              </Button>
            }
          >
            Someone saved a newer version. Your edits are still on this page: copy anything you
            need, then reload. Reloading replaces your edits with the latest version.
          </Alert>
        ) : null}
        {saveState.kind === "error" ? <Alert variant="error">{saveState.message}</Alert> : null}
        {status === "SENT" ? (
          <Alert variant="info" title={`Sent ${formatDate(sentAt)}`}>
            You can still edit and save. Download a new PDF and let the client know if you change
            it.
          </Alert>
        ) : null}

        <Card>
          <CardHeader title="Overview" />
          <CardBody className="space-y-4">
            <Field id={`${idPrefix}-title`} label="Proposal title" error={errors.title}>
              {(control) => (
                <Input
                  {...control}
                  value={draft.title}
                  onChange={(event) => update("title", event.target.value)}
                />
              )}
            </Field>
            <Field
              id={`${idPrefix}-summary`}
              label="Summary"
              isOptional
              error={errors.summary}
              hint="A short introduction for the client."
            >
              {(control) => (
                <Textarea
                  {...control}
                  rows={4}
                  value={draft.summary}
                  onChange={(event) => update("summary", event.target.value)}
                />
              )}
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Objectives"
            description="What the client gets out of this work. Use the arrows to reorder."
          />
          <CardBody>
            <StringListEditor
              idPrefix={`${idPrefix}-objective`}
              itemLabel="Objective"
              entries={draft.objectives}
              onChange={(objectives) => update("objectives", objectives)}
              errorPath="objectives"
              errors={errors}
              maxItems={MAX_OBJECTIVES}
              placeholder="e.g. Load the home page in under 2.5 seconds on mobile"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Findings addressed"
            description="Measured findings from the audit that this proposal fixes."
          />
          <CardBody>
            {draft.selectedFindings.length === 0 ? (
              <p className="text-sm text-slate-600">
                No findings selected. Create a new draft from the lead page to add some.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {draft.selectedFindings.map((finding) => (
                  <li
                    key={`${finding.device}:${finding.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 py-1 pr-1 pl-3 text-sm text-slate-800 ring-1 ring-slate-200"
                  >
                    <span>
                      {finding.title}{" "}
                      <span className="text-slate-600">({DEVICE_LABELS[finding.device]})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          "selectedFindings",
                          draft.selectedFindings.filter((item) => item !== finding),
                        )
                      }
                      className="rounded-full p-1 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                      aria-label={`Remove finding: ${finding.title} (${DEVICE_LABELS[finding.device]})`}
                    >
                      <X aria-hidden="true" className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Services and estimates"
            description="Prices are entered in whole currency units and stored exactly."
            action={
              <p className="text-sm text-slate-700">
                Total:{" "}
                <span className="font-semibold text-slate-900 tabular-nums">
                  {formatMoney(totalCents, draft.currency)}
                </span>{" "}
                <Badge tone="warning">Estimate</Badge>
              </p>
            }
          />
          <CardBody className="space-y-4">
            {draft.items.length === 0 ? (
              <EmptyState
                as="h3"
                title="Add your first item"
                description="Each item is a service with deliverables, an estimated duration and an estimated price."
              />
            ) : (
              draft.items.map((item, index) => (
                <ProposalItemEditor
                  key={item.key}
                  item={item}
                  index={index}
                  count={draft.items.length}
                  idPrefix={idPrefix}
                  currency={draft.currency}
                  errors={errors}
                  onChange={(next) => updateItem(index, next)}
                  onMove={(offset) => moveItem(index, offset)}
                  onRemove={() =>
                    update(
                      "items",
                      draft.items.filter((_, itemIndex) => itemIndex !== index),
                    )
                  }
                />
              ))
            )}
            <Button
              variant="secondary"
              onClick={() => update("items", [...draft.items, emptyItem()])}
              disabled={draft.items.length >= MAX_ITEMS}
            >
              <Plus aria-hidden="true" className="size-4" />
              Add service item
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Terms" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field
              id={`${idPrefix}-timeline`}
              label={
                <>
                  Timeline{" "}
                  <Badge tone="warning" className="ml-1 align-middle">
                    Estimate
                  </Badge>
                </>
              }
              isOptional
              hint="e.g. 4–6 weeks from kick-off"
              error={errors.timelineEstimate}
            >
              {(control) => (
                <Input
                  {...control}
                  value={draft.timelineEstimate}
                  onChange={(event) => update("timelineEstimate", event.target.value)}
                />
              )}
            </Field>
            <Field id={`${idPrefix}-currency`} label="Currency" error={errors.currency}>
              {(control) => (
                <Select
                  {...control}
                  value={draft.currency}
                  onChange={(event) => update("currency", event.target.value)}
                >
                  {currencies.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field
              id={`${idPrefix}-valid-until`}
              label="Valid until"
              isOptional
              error={errors.validUntil}
            >
              {(control) => (
                <Input
                  {...control}
                  type="date"
                  value={draft.validUntil}
                  onChange={(event) => update("validUntil", event.target.value)}
                />
              )}
            </Field>
            <Field
              id={`${idPrefix}-assumptions`}
              label="Assumptions"
              isOptional
              error={errors.assumptions}
              className="sm:col-span-2"
              hint="What the estimate depends on, e.g. access to hosting and content provided by the client."
            >
              {(control) => (
                <Textarea
                  {...control}
                  rows={3}
                  value={draft.assumptions}
                  onChange={(event) => update("assumptions", event.target.value)}
                />
              )}
            </Field>
          </CardBody>
        </Card>
      </div>

      <aside aria-label="Proposal actions" className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <ProposalStatusBadge status={status} />
              <p aria-live="polite" className="flex items-center gap-1 text-xs text-slate-600">
                {saveState.kind === "saved" && !isDirty ? (
                  <Check aria-hidden="true" className="size-3.5 text-emerald-700" />
                ) : null}
                {saveStatusText}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600">Estimated total</p>
              <p className="text-2xl font-semibold text-slate-900 tabular-nums">
                {formatMoney(totalCents, draft.currency)}
              </p>
              <Badge tone="warning">Estimate</Badge>
            </div>
            <div className="hidden lg:block [&>button]:w-full">{saveButton}</div>
            <div className="space-y-1">
              <DownloadButton
                url={`/api/admin/proposals/${proposal.id}/pdf`}
                label="Download PDF"
                pendingLabel="Preparing PDF…"
                errorMessage="PDF could not be created. Try again."
                fallbackFilename={`nexora-proposal-${proposal.id}.pdf`}
                describedBy={isDirty ? `${idPrefix}-pdf-hint` : undefined}
              />
              {isDirty ? (
                <p id={`${idPrefix}-pdf-hint`} className="text-xs text-slate-600">
                  The PDF uses the last saved version.
                </p>
              ) : null}
            </div>
            <SendControl
              status={status}
              isDirty={isDirty}
              sendState={sendState}
              onStart={() => setSendState({ kind: "confirming" })}
              onCancel={() => setSendState({ kind: "idle" })}
              onConfirm={handleSend}
            />
            <p className="border-t border-slate-200 pt-3 text-xs text-slate-600">
              {ATTRIBUTION.estimates}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader as="h2" title="Client" />
          <CardBody className="space-y-1 text-sm">
            <p className="font-medium text-slate-900">
              {proposal.lead.businessName ?? proposal.lead.name ?? proposal.lead.email}
            </p>
            <p className="break-all text-slate-600">{proposal.lead.email}</p>
            <Link
              href={`/admin/leads/${proposal.lead.id}`}
              className="inline-block pt-1 font-medium text-brand-teal-dark underline underline-offset-2"
            >
              Open lead
            </Link>
            {proposal.audit ? (
              <Link
                href={`/audit/${proposal.audit.id}`}
                target="_blank"
                className="block font-medium text-brand-teal-dark underline underline-offset-2"
              >
                Audit report ({formatDate(proposal.audit.createdAt)})
                <span className="sr-only"> (opens in a new tab)</span>
              </Link>
            ) : null}
            <p className="pt-2 text-xs text-slate-600">
              Created {formatDate(proposal.createdAt)}
              {proposal.createdBy ? ` by ${proposal.createdBy.name}` : ""}
            </p>
          </CardBody>
        </Card>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <p className="text-sm text-slate-700">{saveStatusText}</p>
        {saveButton}
      </div>
    </div>
  );
}

type SendControlProps = {
  status: ProposalStatus;
  isDirty: boolean;
  sendState: SendState;
  onStart: () => void;
  onCancel: () => void;
  onConfirm: () => void;
};

/** "Mark as sent" with an inline confirmation step (no browser dialog). */
function SendControl({
  status,
  isDirty,
  sendState,
  onStart,
  onCancel,
  onConfirm,
}: SendControlProps) {
  if (status === "SENT") {
    return <p className="text-sm text-emerald-800">Marked as sent.</p>;
  }
  if (sendState.kind === "confirming" || sendState.kind === "sending") {
    return (
      <div
        role="group"
        aria-labelledby="send-confirm-title"
        className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-3"
      >
        <p id="send-confirm-title" className="text-sm font-semibold text-amber-900">
          Mark this proposal as sent?
        </p>
        <p className="text-xs text-amber-900">
          Do this after you have emailed the PDF. A New or Contacted lead moves to &ldquo;Proposal
          sent&rdquo;.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={onConfirm} isLoading={sendState.kind === "sending"}>
            {sendState.kind === "sending" ? "Marking…" : "Yes, mark as sent"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onCancel}
            disabled={sendState.kind === "sending"}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <Button variant="secondary" className="w-full" onClick={onStart} disabled={isDirty}>
        <Send aria-hidden="true" className="size-4" />
        Mark as sent
      </Button>
      {isDirty ? <p className="text-xs text-slate-600">Save your changes first.</p> : null}
      {sendState.kind === "error" ? (
        <p role="alert" className="text-sm text-red-700">
          {sendState.message}
        </p>
      ) : null}
    </div>
  );
}
