// Client-safe display formatters shared by the UI and the PDF reports.
// Formatting only: they never invent a value. Missing data → NOT_AVAILABLE.

export const NOT_AVAILABLE = "Not available";

const LOCALE = "en-GB";

/** "9 Dec 2026" */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return NOT_AVAILABLE;
  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/** "9 Dec 2026, 14:05" */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return NOT_AVAILABLE;
  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** 0–100 score, or "Not available" (never 0 for missing). */
export function formatScore(score: number | null | undefined): string {
  return score === null || score === undefined ? NOT_AVAILABLE : String(Math.round(score));
}

/** 850 → "850 ms", 2340 → "2.3 s" */
export function formatMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return NOT_AVAILABLE;
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

/** Cumulative Layout Shift is unitless: 0.123 → "0.12" */
export function formatCls(value: number | null | undefined): string {
  return value === null || value === undefined ? NOT_AVAILABLE : value.toFixed(2);
}

/** 150000 cents, "USD" → "$1,500" (no decimals when whole). */
export function formatMoney(cents: number, currency: string): string {
  const amount = cents / 100;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
