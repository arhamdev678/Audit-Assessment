import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { ATTRIBUTION, SITE } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="relative border-t border-brand-gold-bright/40 bg-brand-navy-dark text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3">
          <Logo tone="light" />
          <p className="max-w-sm text-sm">
            {SITE.tagline} by {SITE.companyName}.
          </p>
          <p className="max-w-md text-xs leading-relaxed text-slate-400">{ATTRIBUTION.footer}</p>
        </div>
        <nav aria-label="Footer" className="md:justify-self-end">
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/#audit" className="transition-colors hover:text-brand-gold-light">
                Run a free audit
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="transition-colors hover:text-brand-gold-light">
                Privacy notice
              </Link>
            </li>
            <li>
              <a
                href={`mailto:${SITE.contactEmail}`}
                className="transition-colors hover:text-brand-gold-light"
              >
                Contact: {SITE.contactEmail}
              </a>
            </li>
            <li>
              <Link href="/admin/login" className="transition-colors hover:text-brand-gold-light">
                Team sign in
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-slate-400 sm:px-6">
          © {SITE.companyName}
        </p>
      </div>
    </footer>
  );
}
