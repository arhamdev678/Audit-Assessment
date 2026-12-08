// Client-safe constants for the audit feature.

/** Same limit as the server-side URL guard; repeated here so client code never imports server files. */
export const MAX_URL_LENGTH_CLIENT = 2048;

/** Display order of devices everywhere (UI, PDF). */
export const DEVICE_ORDER = ["MOBILE", "DESKTOP"] as const;

export const DEVICE_LABELS = { MOBILE: "Mobile", DESKTOP: "Desktop" } as const;

export const CATEGORY_LABELS = {
  performance: "Performance",
  accessibility: "Accessibility",
  "best-practices": "Best practices",
  seo: "SEO",
} as const;

/** Lighthouse score bands (0–100). Used for colours and labels, never to invent values. */
export const SCORE_BANDS = { goodFrom: 90, averageFrom: 50 } as const;
