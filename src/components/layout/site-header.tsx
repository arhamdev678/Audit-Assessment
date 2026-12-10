import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#what-we-check", label: "What we check" },
  { href: "/#transparency", label: "Our data" },
  { href: "/privacy", label: "Privacy" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-brand-ivory-dark bg-brand-cream/95 backdrop-blur supports-[backdrop-filter]:bg-brand-cream/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="rounded-md" aria-label="NEXORA AI home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:text-brand-gold-dark"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/#audit" className={buttonClasses({ size: "sm" })}>
          Free audit
        </Link>
      </div>
    </header>
  );
}
