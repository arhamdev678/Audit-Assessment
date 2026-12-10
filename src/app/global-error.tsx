"use client";

import "./globals.css";
import { ERROR_CATALOG } from "@/lib/errors";

type GlobalErrorProps = { error: unknown; retry: () => void };

/** Replaces the root layout when it fails, so it brings its own document and minimal styles. */
export default function GlobalError({ retry }: GlobalErrorProps) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-slate-50 px-4 font-sans text-slate-900">
        <title>Something went wrong — NEXORA AI</title>
        <main
          role="alert"
          className="w-full max-w-lg rounded-xl border border-red-200 bg-white px-6 py-10 text-center shadow-sm"
        >
          <p className="text-sm font-semibold tracking-wider text-brand-navy">NEXORA AI</p>
          <h1 className="mt-4 text-xl font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-700">{ERROR_CATALOG.INTERNAL.message}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-6 inline-flex min-h-10 items-center rounded-lg bg-brand-gold-bright px-4 text-sm font-semibold text-brand-navy-dark hover:bg-brand-gold-light"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
