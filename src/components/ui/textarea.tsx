import type { ComponentProps } from "react";
import { CONTROL_CLASSES } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Textarea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return <textarea rows={rows} className={cn(CONTROL_CLASSES, "py-2.5", className)} {...props} />;
}
