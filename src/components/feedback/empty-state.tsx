import { Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title: string;
  /** Why it is empty and what to do next. */
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  as?: "h2" | "h3" | "h4";
  className?: string;
};

export function EmptyState({
  title,
  description,
  action,
  icon,
  as: Heading = "h2",
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="flex size-12 items-center justify-center rounded-full bg-brand-ivory text-brand-gold-dark"
      >
        {icon ?? <Inbox className="size-6" />}
      </div>
      <Heading className="mt-4 text-base font-semibold text-slate-900">{title}</Heading>
      {description ? (
        <div className="mt-1 max-w-md text-sm text-slate-600">{description}</div>
      ) : null}
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}
