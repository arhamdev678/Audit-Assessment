import { Suspense } from "react";
import { AdminShell } from "@/components/layout/admin-shell";
import { AdminShellSkeleton } from "@/components/layout/admin-shell-skeleton";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { requirePageSession } from "@/features/auth/server/auth.service";

/** UX gate only: every admin API handler checks the session and role again (requireRole). */
export default function ProtectedLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const session = await requirePageSession();
  return (
    <AdminShell user={{ name: session.name, role: session.role }} logout={<LogoutButton />}>
      {children}
    </AdminShell>
  );
}
