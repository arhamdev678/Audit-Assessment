"use client";

import { FileSearch, FileText, LayoutDashboard, Menu, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, isExact: true },
  { href: "/admin/leads", label: "Leads", icon: Users, isExact: false },
  { href: "/admin/audits", label: "Audits", icon: FileSearch, isExact: false },
  { href: "/admin/proposals", label: "Proposals", icon: FileText, isExact: false },
] as const;

const ROLE_LABELS: Record<string, string> = { ADMIN: "Admin", MEMBER: "Team member" };

type AdminShellProps = {
  user: { name: string; role: string };
  /** The sign-out control (lives in the auth feature, passed in to keep this shell generic). */
  logout: ReactNode;
  children: ReactNode;
};

function isActive(pathname: string, href: string, isExact: boolean): boolean {
  if (isExact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <ul className="space-y-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon, isExact }) => {
        const isCurrent = isActive(pathname, href, isExact);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isCurrent
                  ? "bg-white/10 text-white ring-1 ring-brand-gold-bright/40"
                  : "text-white/85 hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon
                aria-hidden="true"
                className={cn(
                  "size-5",
                  isCurrent ? "text-brand-gold-bright" : "text-brand-gold-light/70",
                )}
              />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function UserCard({ user, logout }: Pick<AdminShellProps, "user" | "logout">) {
  return (
    <div className="space-y-3 border-t border-white/10 pt-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-gold-bright font-display text-sm font-bold text-brand-navy-dark"
        >
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">{user.name}</p>
          <p className="text-xs text-slate-300">{ROLE_LABELS[user.role] ?? user.role}</p>
        </div>
      </div>
      {logout}
    </div>
  );
}

/** Admin layout: fixed sidebar on large screens, top bar with a disclosure menu on small ones. */
export function AdminShell({ user, logout, children }: AdminShellProps) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-brand-cream lg:flex-row">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-brand-gold-bright/30 bg-brand-navy px-4 py-5 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link href="/admin" className="mb-8 rounded-md px-2" aria-label="NEXORA AI dashboard">
          <Logo tone="light" />
        </Link>
        <nav aria-label="Admin" className="flex-1">
          <NavLinks pathname={pathname} />
        </nav>
        <UserCard user={user} logout={logout} />
      </aside>

      <div className="sticky top-0 z-30 bg-brand-navy lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/admin" className="rounded-md" aria-label="NEXORA AI dashboard">
            <Logo tone="light" />
          </Link>
          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-controls="admin-mobile-menu"
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white hover:bg-white/10"
          >
            {isMenuOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
            Menu
          </button>
        </div>
        <div
          id="admin-mobile-menu"
          hidden={!isMenuOpen}
          className="space-y-4 border-t border-white/10 px-4 pt-3 pb-4"
        >
          <nav aria-label="Admin">
            <NavLinks pathname={pathname} onNavigate={() => setIsMenuOpen(false)} />
          </nav>
          <UserCard user={user} logout={logout} />
        </div>
      </div>

      <main id="main" tabIndex={-1} className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  );
}
