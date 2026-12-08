import type { ComponentProps, ReactNode } from "react";
import { FieldError } from "@/components/ui/field-error";
import { cn } from "@/lib/utils";

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  error?: string | null;
};

/** Checkbox with its label to the right, an optional description and a linked error. */
export function Checkbox({ id, label, description, error, className, ...props }: CheckboxProps) {
  const descriptionId = description ? `${id}-description` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={className}>
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className={cn(
            "mt-0.5 size-5 shrink-0 cursor-pointer rounded border-slate-400 accent-brand-teal-dark",
            "disabled:cursor-not-allowed",
          )}
          {...props}
        />
        <div className="text-sm">
          <label htmlFor={id} className="cursor-pointer font-medium text-slate-800">
            {label}
          </label>
          {description ? (
            <p id={descriptionId ?? undefined} className="mt-0.5 text-slate-600">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      <FieldError id={`${id}-error`} message={error} className="ml-8" />
    </div>
  );
}
