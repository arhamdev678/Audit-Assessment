import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type TableProps = {
  /** Describes the table for screen readers (visually hidden). */
  caption: string;
  className?: string;
  children: ReactNode;
};

/**
 * Responsive table: scrolls sideways on small screens. The wrapper is focusable and labelled
 * so keyboard users can scroll it too.
 */
export function Table({ caption, className, children }: TableProps) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className={cn("overflow-x-auto rounded-xl border border-slate-200 bg-white", className)}
    >
      <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase">
      {children}
    </thead>
  );
}

export function Th({ className, ...props }: ComponentProps<"th">) {
  return <th scope="col" className={cn("px-4 py-3 font-semibold", className)} {...props} />;
}

export function Td({ className, ...props }: ComponentProps<"td">) {
  return <td className={cn("px-4 py-3 align-top text-slate-700", className)} {...props} />;
}

export function Tr({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      className={cn("border-b border-slate-100 last:border-0 hover:bg-slate-50/60", className)}
      {...props}
    />
  );
}
