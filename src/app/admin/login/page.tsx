import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/layout/logo";
import { Alert } from "@/components/ui/alert";
import { SITE } from "@/config/site";
import { AUTH_PATHS } from "@/features/auth/auth.types";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Team sign in — NEXORA AI" };

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-brand-gold-bright/30 bg-brand-navy p-12 text-white lg:flex">
        <div
          aria-hidden="true"
          className="absolute -bottom-40 -left-40 size-[30rem] rounded-full bg-brand-gold-bright/10 blur-3xl"
        />
        <Logo tone="light" />
        <div className="relative">
          <p className="font-display text-4xl leading-tight font-semibold">
            Every lead starts with <span className="text-brand-gold-light italic">real data.</span>
          </p>
          <p className="mt-3 max-w-md text-slate-300">
            Review audits, follow up on leads and build proposals from measured findings.
          </p>
        </div>
        <p className="text-sm text-slate-400">© {SITE.companyName}</p>
      </div>
      <main id="main" className="flex items-center justify-center bg-white px-4 py-12 sm:px-6">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2">
            <div className="lg:hidden">
              <Logo />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Sign in to {SITE.productName}
            </h1>
            <p className="text-sm text-slate-600">For {SITE.companyName} team members.</p>
          </div>
          <Suspense fallback={null}>
            <ExpiredNotice searchParams={searchParams} />
          </Suspense>
          <LoginForm />
          <Link
            href="/"
            className="block text-sm text-brand-gold-dark underline underline-offset-2"
          >
            Back to the public site
          </Link>
        </div>
      </main>
    </div>
  );
}

async function ExpiredNotice({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  const query = await searchParams;
  if (!query[AUTH_PATHS.expiredParam]) return null;
  return <Alert variant="info">Your session ended. Please sign in again.</Alert>;
}
