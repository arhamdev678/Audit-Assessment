import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type SpinnerProps = {
  className?: string;
  /** Screen-reader text. Leave empty when a visible label sits next to the spinner. */
  label?: string;
};

export function Spinner({ className, label }: SpinnerProps) {
  return (
    <>
      <LoaderCircle
        aria-hidden="true"
        className={cn("size-5 shrink-0 animate-spin motion-reduce:animate-none", className)}
      />
      {label ? <span className="sr-only">{label}</span> : null}
    </>
  );
}
