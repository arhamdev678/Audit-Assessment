import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type LabelProps = ComponentProps<"label"> & { isOptional?: boolean };

export function Label({ className, children, isOptional = false, ...props }: LabelProps) {
  return (
    <label className={cn("block text-sm font-medium text-slate-800", className)} {...props}>
      {children}
      {isOptional ? <span className="ml-1 font-normal text-slate-600">(optional)</span> : null}
    </label>
  );
}
