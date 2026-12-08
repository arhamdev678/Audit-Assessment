"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { createKey, type ListEntry } from "@/features/proposals/components/proposal-draft";

type StringListEditorProps = {
  /** Prefix for input ids, unique on the page. */
  idPrefix: string;
  /** Singular noun used in labels: "Objective", "Deliverable". */
  itemLabel: string;
  entries: ListEntry[];
  onChange: (entries: ListEntry[]) => void;
  /** Error path prefix, e.g. "objectives" → errors["objectives.0"]. */
  errorPath: string;
  errors: Record<string, string>;
  maxItems: number;
  placeholder?: string;
};

/** Editable list of short texts: add, remove and move up/down (keyboard friendly buttons). */
export function StringListEditor({
  idPrefix,
  itemLabel,
  entries,
  onChange,
  errorPath,
  errors,
  maxItems,
  placeholder,
}: StringListEditorProps) {
  function update(index: number, value: string) {
    onChange(
      entries.map((entry, entryIndex) => (entryIndex === index ? { ...entry, value } : entry)),
    );
  }

  function move(index: number, offset: -1 | 1) {
    const target = index + offset;
    const next = [...entries];
    const [moved] = next.splice(index, 1);
    if (!moved || target < 0 || target > entries.length - 1) return;
    next.splice(target, 0, moved);
    onChange(next);
  }

  return (
    <div className="space-y-2">
      {entries.length === 0 ? <p className="text-sm text-slate-600">None yet.</p> : null}
      <ol className="space-y-2">
        {entries.map((entry, index) => {
          const inputId = `${idPrefix}-${index}`;
          const error = errors[`${errorPath}.${index}`];
          const position = `${itemLabel} ${index + 1}`;
          return (
            <li key={entry.key}>
              <div className="flex items-center gap-1.5">
                <label htmlFor={inputId} className="sr-only">
                  {position}
                </label>
                <span
                  aria-hidden="true"
                  className="w-5 shrink-0 text-right text-xs text-slate-500 tabular-nums"
                >
                  {index + 1}.
                </span>
                <Input
                  id={inputId}
                  value={entry.value}
                  placeholder={placeholder}
                  onChange={(event) => update(index, event.target.value)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${inputId}-error` : undefined}
                  className="h-10"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${position} up`}
                >
                  <ArrowUp aria-hidden="true" className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  onClick={() => move(index, 1)}
                  disabled={index === entries.length - 1}
                  aria-label={`Move ${position} down`}
                >
                  <ArrowDown aria-hidden="true" className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="px-2 text-red-700 hover:bg-red-50 hover:text-red-800"
                  onClick={() => onChange(entries.filter((_, entryIndex) => entryIndex !== index))}
                  aria-label={`Remove ${position}`}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </Button>
              </div>
              <FieldError id={`${inputId}-error`} message={error} className="ml-6" />
            </li>
          );
        })}
      </ol>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onChange([...entries, { key: createKey(), value: "" }])}
        disabled={entries.length >= maxItems}
      >
        <Plus aria-hidden="true" className="size-4" />
        Add {itemLabel.toLowerCase()}
      </Button>
    </div>
  );
}
