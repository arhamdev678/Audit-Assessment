import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  info: { classes: "border-sky-200 bg-sky-50 text-sky-900", icon: Info },
  success: { classes: "border-emerald-200 bg-emerald-50 text-emerald-900", icon: CircleCheck },
  warning: { classes: "border-amber-200 bg-amber-50 text-amber-900", icon: TriangleAlert },
  error: { classes: "border-red-200 bg-red-50 text-red-900", icon: CircleAlert },
} as const;

export type AlertVariant = keyof typeof VARIANTS;

type AlertProps = Omit<ComponentProps<"div">, "title"> & {
  variant?: AlertVariant;
  title?: ReactNode;
  /** Buttons shown under the message (e.g. Retry). */
  action?: ReactNode;
};

/** Inline message. Errors use `role="alert"` (announced at once); others use `role="status"`. */
export function Alert({
  variant = "info",
  title,
  action,
  className,
  children,
  ...props
}: AlertProps) {
  const { classes, icon: Icon } = VARIANTS[variant];
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-lg border p-4 text-sm", classes, className)}
      {...props}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="leading-relaxed">{children}</div> : null}
        {action ? <div className="flex flex-wrap gap-2 pt-2">{action}</div> : null}
      </div>
    </div>
  );
}
