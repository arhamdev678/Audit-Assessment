"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { parsePriceToCents, type ItemDraft } from "@/features/proposals/components/proposal-draft";
import { StringListEditor } from "@/features/proposals/components/string-list-editor";
import { formatMoney } from "@/lib/format";

/** Same limit as proposalItemInputSchema.deliverables.max(). */
const MAX_DELIVERABLES = 20;

type ProposalItemEditorProps = {
  item: ItemDraft;
  index: number;
  count: number;
  idPrefix: string;
  currency: string;
  errors: Record<string, string>;
  onChange: (item: ItemDraft) => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
};

export function ProposalItemEditor({
  item,
  index,
  count,
  idPrefix,
  currency,
  errors,
  onChange,
  onMove,
  onRemove,
}: ProposalItemEditorProps) {
  const path = `items.${index}`;
  const id = `${idPrefix}-item-${index}`;
  const priceCents = parsePriceToCents(item.price);
  const name = item.service.trim() || `Service ${index + 1}`;

  function update<K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) {
    onChange({ ...item, [key]: value });
  }

  return (
    <fieldset className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <legend className="sr-only">{name}</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p aria-hidden="true" className="text-sm font-semibold text-slate-900">
          {index + 1}. {name}
        </p>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="px-2"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={`Move ${name} up`}
          >
            <ArrowUp aria-hidden="true" className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="px-2"
            onClick={() => onMove(1)}
            disabled={index === count - 1}
            aria-label={`Move ${name} down`}
          >
            <ArrowDown aria-hidden="true" className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-700 hover:bg-red-50 hover:text-red-800"
            onClick={onRemove}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            Remove<span className="sr-only"> {name}</span>
          </Button>
        </div>
      </div>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Field
          id={`${id}-service`}
          label="Service"
          error={errors[`${path}.service`]}
          className="sm:col-span-2"
        >
          {(control) => (
            <Input
              {...control}
              value={item.service}
              placeholder="e.g. Image optimisation"
              onChange={(event) => update("service", event.target.value)}
            />
          )}
        </Field>
        <Field
          id={`${id}-description`}
          label="Description"
          isOptional
          error={errors[`${path}.description`]}
          className="sm:col-span-2"
        >
          {(control) => (
            <Textarea
              {...control}
              rows={2}
              value={item.description}
              onChange={(event) => update("description", event.target.value)}
            />
          )}
        </Field>
        <Field
          id={`${id}-price`}
          label={
            <>
              Price ({currency}){" "}
              <Badge tone="warning" className="ml-1 align-middle">
                Estimate
              </Badge>
            </>
          }
          hint={
            priceCents === null
              ? "Whole amount, e.g. 1500 or 1500.50"
              : `Shown as ${formatMoney(priceCents, currency)}`
          }
          error={errors[`${path}.price`]}
        >
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              value={item.price}
              placeholder="0"
              onChange={(event) => update("price", event.target.value)}
            />
          )}
        </Field>
        <Field
          id={`${id}-weeks`}
          label={
            <>
              Duration in weeks{" "}
              <Badge tone="warning" className="ml-1 align-middle">
                Estimate
              </Badge>
            </>
          }
          isOptional
          error={errors[`${path}.estimatedWeeks`]}
        >
          {(control) => (
            <Input
              {...control}
              inputMode="numeric"
              value={item.estimatedWeeks}
              onChange={(event) => update("estimatedWeeks", event.target.value)}
            />
          )}
        </Field>
      </div>

      <div className="mt-4 space-y-2">
        <p id={`${id}-deliverables-label`} className="text-sm font-medium text-slate-800">
          Deliverables
        </p>
        <div role="group" aria-labelledby={`${id}-deliverables-label`}>
          <StringListEditor
            idPrefix={`${id}-deliverable`}
            itemLabel="Deliverable"
            entries={item.deliverables}
            onChange={(deliverables) => update("deliverables", deliverables)}
            errorPath={`${path}.deliverables`}
            errors={errors}
            maxItems={MAX_DELIVERABLES}
            placeholder="e.g. Compressed WebP versions of all hero images"
          />
        </div>
      </div>
    </fieldset>
  );
}
