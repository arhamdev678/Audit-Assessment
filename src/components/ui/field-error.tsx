import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type FieldErrorProps = {
  /** Must match the control's `aria-describedby`. */
  id: string;
  message?: string | null;
  className?: string;
};

export function FieldError({ id, message, className }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p id={id} className={cn("mt-1.5 flex items-start gap-1.5 text-sm text-red-700", className)}>
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
