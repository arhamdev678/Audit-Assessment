import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONE_CLASSES = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-300",
  info: "bg-sky-50 text-sky-800 ring-sky-200",
  success: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  warning: "bg-amber-50 text-amber-800 ring-amber-200",
  danger: "bg-red-50 text-red-800 ring-red-200",
  brand: "bg-brand-ivory text-brand-gold-darker ring-brand-ivory-dark",
  navy: "bg-brand-navy text-white ring-brand-navy",
} as const;

export type BadgeTone = keyof typeof TONE_CLASSES;

type BadgeProps = {
  tone?: BadgeTone;
  /** Decorative icon shown before the text. The text itself carries the meaning. */
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Small status label. Always has text, so status is never shown by colour alone. */
export function Badge({ tone = "neutral", icon, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
