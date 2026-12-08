// Default content for new proposal drafts. Every price and duration here is a PLACEHOLDER
// ESTIMATE that the team edits per client; the UI and PDF always label them "Estimate".
import type { FindingCategory } from "@/features/audit/audit.types";

export type ServiceTemplate = {
  service: string;
  /** One sentence used as a proposal objective. */
  objective: string;
  description: string;
  deliverables: readonly string[];
  /** Placeholder estimate, edited per client. */
  estimatedWeeks: number;
  /** Placeholder estimate in minor units (cents) of PROPOSAL_DEFAULTS.currency. */
  priceCents: number;
};

/** Order in which service lines appear in a new draft. */
export const SERVICE_CATEGORY_ORDER = [
  "performance",
  "accessibility",
  "best-practices",
  "seo",
] as const satisfies readonly FindingCategory[];

export const SERVICE_TEMPLATES = {
  performance: {
    service: "Performance optimisation",
    objective: "Make key pages load faster, especially on mobile connections.",
    description:
      "Address the measured performance findings selected from the PageSpeed Insights audit.",
    deliverables: ["Before/after PageSpeed Insights measurements"],
    estimatedWeeks: 3,
    priceCents: 180_000,
  },
  accessibility: {
    service: "Accessibility improvements",
    objective: "Make the website easier to use for everyone, including assistive technology users.",
    description: "Fix the accessibility issues selected from the Lighthouse accessibility audit.",
    deliverables: ["Accessibility re-check with Lighthouse"],
    estimatedWeeks: 2,
    priceCents: 120_000,
  },
  "best-practices": {
    service: "Technical best practices",
    objective: "Bring the website in line with modern security and web platform best practices.",
    description: "Resolve the best-practice findings selected from the Lighthouse audit.",
    deliverables: ["Best-practices re-check with Lighthouse"],
    estimatedWeeks: 2,
    priceCents: 90_000,
  },
  seo: {
    service: "Technical SEO",
    objective: "Help search engines discover, understand and present the website correctly.",
    description: "Fix the technical SEO findings selected from the Lighthouse SEO audit.",
    deliverables: ["SEO re-check with Lighthouse"],
    estimatedWeeks: 2,
    priceCents: 100_000,
  },
} as const satisfies Record<FindingCategory, ServiceTemplate>;

export const PROPOSAL_DEFAULTS = {
  /** ISO 4217. */
  currency: "USD",
  validityDays: 30,
  titlePrefix: "Website growth proposal",
  assumptions:
    "Prices and timelines are estimates based on the automated audit and are confirmed after a short discovery call. " +
    "We assume access to the website's code or CMS, a staging environment, and timely feedback from your team. " +
    "Third-party services, content writing and hosting costs are not included unless listed.",
} as const;
