import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DATA_NOTICE, SITE } from "@/config/site";

export const metadata: Metadata = { title: "Privacy notice — NEXORA AI" };

const COLLECTED = [
  ["Website address", "Always. It is what we test."],
  [
    "Name, email, business name, message",
    "Only if you ask for a follow-up. All optional except email.",
  ],
  ["Consent time", "When you tick the consent box, so we can show you agreed to be contacted."],
  [
    "Hashed IP address",
    "A one-way code made from your IP, used only to limit abuse. We never store the raw IP.",
  ],
] as const;

const PROCESSORS = [
  ["Google PageSpeed Insights", "Tests the website address you enter. Receives only the address."],
  [
    "Anthropic (Claude)",
    "Writes recommendations. Receives only the address and its measured results, never your name, email, business name or message.",
  ],
  ["Neon", "Hosts our database in the cloud, where audits and follow-up requests are stored."],
  ["Vercel", "Hosts this website and runs our servers."],
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-slate-700 sm:text-base">
        {children}
      </div>
    </section>
  );
}

function DefinitionTable({
  caption,
  rows,
}: {
  caption: string;
  rows: readonly (readonly [string, string])[];
}) {
  return (
    <dl
      aria-label={caption}
      className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white"
    >
      {rows.map(([term, detail]) => (
        <div key={term} className="grid gap-1 px-4 py-3 sm:grid-cols-[14rem_1fr] sm:gap-4">
          <dt className="font-medium text-slate-900">{term}</dt>
          <dd className="text-slate-700">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl space-y-10 px-4 py-12 sm:px-6 sm:py-16">
      <header className="space-y-3">
        <p className="text-sm font-semibold tracking-wider text-brand-gold-dark uppercase">
          Privacy notice
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          What we collect and why, in plain language
        </h1>
        <p className="text-base text-slate-600">
          {SITE.productName} is run by {SITE.companyName}. We collect as little as possible.{" "}
          {DATA_NOTICE.short}
        </p>
      </header>

      <Section title="What we collect">
        <DefinitionTable caption="Data we collect" rows={COLLECTED} />
      </Section>

      <Section title="Why we use it">
        <p>
          We use the website address to run the audit, show your results and create your PDF report.
        </p>
        <p>
          We use your contact details only to follow up about this audit, and only if you asked us
          to. We do not sell your data, add you to newsletters or share it with advertisers.
        </p>
      </Section>

      <Section title="Who processes it">
        <DefinitionTable caption="Services that process data" rows={PROCESSORS} />
      </Section>

      <Section title="How long we keep it">
        <p>
          Audit results are kept so your results link and report keep working. Follow-up requests
          are kept while we are in contact with you and then closed. The hashed IP is only used for
          short rate-limit windows.
        </p>
      </Section>

      <Section title="Your choices">
        <p>
          You can use the audit without giving any personal details. To see, correct or delete the
          details you gave us, email{" "}
          <a
            href={`mailto:${SITE.contactEmail}`}
            className="font-medium text-brand-gold-dark underline underline-offset-2"
          >
            {SITE.contactEmail}
          </a>{" "}
          and include the email address you used. We will confirm when it is done.
        </p>
      </Section>
    </article>
  );
}
