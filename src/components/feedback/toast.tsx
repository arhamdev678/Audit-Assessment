"use client";

import { CircleAlert, X } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

type ToastProps = {
  title: string;
  message: string;
  /** Called when the toast closes (button or timeout). Keep it stable (useCallback). */
  onClose: () => void;
  /** Auto-close delay. */
  durationMs?: number;
  className?: string;
};

/**
 * Small notice in the bottom-right corner. Announced politely to screen readers,
 * closes by itself, and can be closed with its button.
 */
export function Toast({ title, message, onClose, durationMs = 8000, className }: ToastProps) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(timer);
  }, [onClose, durationMs]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fixed right-4 bottom-4 z-50 flex w-[calc(100%-2rem)] max-w-sm items-start gap-3 rounded-xl border-l-4 border-brand-gold-bright bg-brand-navy p-4 text-white shadow-2xl ring-1 ring-black/10",
        "motion-safe:animate-[toast-in_200ms_ease-out]",
        className,
      )}
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-gold-light" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-1 text-sm text-slate-300">{message}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="-m-1 rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
      >
        <X aria-hidden="true" className="size-4" />
        <span className="sr-only">Close notice</span>
      </button>
    </div>
  );
}
