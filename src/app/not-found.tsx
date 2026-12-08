import { Compass } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { Logo } from "@/components/layout/logo";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found — NEXORA AI" };

export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-16">
      <Link href="/" className="rounded-md" aria-label="NEXORA AI home">
        <Logo />
      </Link>
      <h1 className="sr-only">Page not found</h1>
      <EmptyState
        className="w-full max-w-lg"
        icon={<Compass className="size-6" />}
        title="We couldn't find that page"
        description="The link may be old or mistyped. You can start a new website audit from the home page."
        action={
          <Link href="/" className={buttonClasses()}>
            Go to the home page
          </Link>
        }
      />
    </main>
  );
}
