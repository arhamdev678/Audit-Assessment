import { SITE } from "@/config/site";
import { cn } from "@/lib/utils";

type LogoProps = {
  /** "light" for navy backgrounds. */
  tone?: "dark" | "light";
  className?: string;
  /** Hide the wordmark (icon only). The accessible name stays. */
  isMarkOnly?: boolean;
};

/** NEXORA AI mark (an "N" whose last stroke ends in an insight node) + wordmark. */
export function Logo({ tone = "dark", className, isMarkOnly = false }: LogoProps) {
  const isLight = tone === "light";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0">
        <rect
          width="32"
          height="32"
          rx="8"
          className={isLight ? "fill-white/10" : "fill-brand-navy"}
        />
        <path
          d="M8.5 22.5V10.5l15 12V10.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="23.5"
          cy="10.5"
          r="3.25"
          className="fill-brand-gold-bright stroke-brand-navy"
          strokeWidth="1.5"
        />
      </svg>
      <span
        className={cn(
          "font-display text-xl font-bold tracking-wide",
          isLight ? "text-white" : "text-brand-navy",
          isMarkOnly && "sr-only",
        )}
      >
        NEXORA <span className={isLight ? "text-brand-gold-light" : "text-brand-gold"}>AI</span>
      </span>
      <span className="sr-only"> — {SITE.tagline}</span>
    </span>
  );
}
