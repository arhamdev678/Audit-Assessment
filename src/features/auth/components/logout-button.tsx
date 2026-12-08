"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AUTH_PATHS } from "@/features/auth/auth.types";
import { apiRequest } from "@/lib/api-client";

export function LogoutButton() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  async function handleLogout() {
    setIsPending(true);
    setHasFailed(false);
    const response = await apiRequest<null>("/api/auth/logout", { method: "POST" });
    if (response.ok) {
      router.replace(AUTH_PATHS.login);
      router.refresh();
      return;
    }
    setIsPending(false);
    setHasFailed(true);
  }

  return (
    <div>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleLogout}
        isLoading={isPending}
        className="w-full justify-start text-slate-200 hover:bg-white/10 hover:text-white"
      >
        {isPending ? null : <LogOut aria-hidden="true" className="size-4" />}
        {isPending ? "Signing out…" : "Sign out"}
      </Button>
      {hasFailed ? (
        <p role="alert" className="mt-1 text-xs text-red-200">
          Couldn&apos;t sign out. Please try again.
        </p>
      ) : null}
    </div>
  );
}
