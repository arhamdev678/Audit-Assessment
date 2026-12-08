import {
  Accessibility,
  ArrowRight,
  BadgeCheck,
  Bot,
  CircleCheck,
  FileDown,
  Gauge,
  Globe,
  Search,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ATTRIBUTION, SITE } from "@/config/site";

const HERO_POINTS = [
  { icon: CircleCheck, text: "Free, no account needed" },
  { icon: Timer, text: "Results in about a minute" },
  { icon: FileDown, text: "Branded PDF report to share" },
] as const;

const STEPS = [
  {
    title: "Enter your website address",
    text: "Any public page works: your home page, a landing page or a product page.",
    icon: Globe,
  },
  {
    title: "We measure it on mobile and desktop",
    text: "Google PageSpeed Insights runs real Lighthouse tests. Nothing is guessed or simulated by us.",
    icon: Gauge,
  },
  {
    title: "Get clear priorities",
    text: "See your scores, the issues found, and AI-written fixes ranked High, Medium and Low.",
    icon: Sparkles,
  },
] as const;

const CHECKS = [
  {
    title: "Performance",
    text: "How fast the page loads and becomes usable: Largest Contentful Paint, blocking time, layout shifts.",
    icon: Gauge,
  },
  {
    title: "SEO",
    text: "Basics that help search engines find and show your page: titles, descriptions, crawlable links.",
    icon: Search,
  },
  {
    title: "Accessibility",
    text: "Whether people using screen readers, keyboards or zoom can use your site: contrast, labels, alt text.",
    icon: Accessibility,
  },
  {
    title: "Best practices",
    text: "Security and quality signals: HTTPS, safe libraries, no console errors, modern image formats.",
    icon: ShieldCheck,
  },
] as const;

function SectionHeading({
  id,
  eyebrow,
  title,
  intro,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold tracking-wider text-brand-teal-dark uppercase">
        {eyebrow}
      </p>
      <h2 id={id} className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
        {title}
      </h2>
      {intro ? <p className="mt-4 text-base text-slate-600">{intro}</p> : null}
    </div>
  );
}

export function LandingHero({ form }: { form: ReactNode }) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-brand-navy text-white"
    >
      {/* Decorative grid + glow, CSS only. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:48px_48px]"
      />
      <div
        aria-hidden="true"
        className="absolute -top-40 -right-40 size-[32rem] rounded-full bg-brand-teal/25 blur-3xl"
      />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-teal-light ring-1 ring-white/15">
            <Sparkles aria-hidden="true" className="size-3.5" />
            {SITE.tagline}
          </p>
          <h1
            id="hero-title"
            className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-5xl"
          >
            Find out what is holding your website back, and how to fix it.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-300">
            NEXORA AI tests your site with Google PageSpeed Insights, then explains the results in
            plain language with prioritised fixes your team can act on this week.
          </p>
          <ul className="mt-8 grid gap-3 text-sm text-slate-200 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {HERO_POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon aria-hidden="true" className="size-5 shrink-0 text-brand-teal-light" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div id="audit" className="scroll-mt-24">
          {form}
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          id="how-it-works"
          eyebrow="How it works"
          title="Three steps, about a minute"
          intro="No sign-up and no technical knowledge needed. You stay in control of what you share."
        />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map(({ title, text, icon: Icon }, index) => (
            <li
              key={title}
              className="relative rounded-2xl border border-slate-200 bg-slate-50 p-6"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-10 items-center justify-center rounded-full bg-brand-navy text-sm font-semibold text-white"
                >
                  {index + 1}
                </span>
                <Icon aria-hidden="true" className="size-6 text-brand-teal" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">
                <span className="sr-only">Step {index + 1}: </span>
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function WhatWeCheck() {
  return (
    <section aria-labelledby="what-we-check" className="bg-brand-mist py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          id="what-we-check"
          eyebrow="What we check"
          title="Four areas that affect visitors and revenue"
          intro="Each area gets a 0–100 score from Lighthouse, on mobile and on desktop."
        />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CHECKS.map(({ title, text, icon: Icon }) => (
            <li
              key={title}
              className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-brand-mist-dark"
            >
              <span
                aria-hidden="true"
                className="flex size-11 items-center justify-center rounded-xl bg-brand-mist text-brand-teal-dark"
              >
                <Icon className="size-6" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function TransparencySection() {
  return (
    <section aria-labelledby="transparency" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          id="transparency"
          eyebrow="Honest data"
          title="You always know where each number comes from"
          intro="Measured results and AI suggestions are kept apart and clearly labelled on screen and in the PDF."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 p-6 sm:p-8">
            <Badge tone="brand" icon={<BadgeCheck aria-hidden="true" className="size-3.5" />}>
              Measured data
            </Badge>
            <h3 className="mt-4 text-xl font-semibold text-slate-900">Google PageSpeed Insights</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              <li className="flex gap-2">
                <CircleCheck
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-brand-teal"
                />
                Scores, speed metrics and issues come straight from Google&apos;s Lighthouse tests.
              </li>
              <li className="flex gap-2">
                <CircleCheck
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-brand-teal"
                />
                We never edit, round up or estimate a score. If a test fails, we show &ldquo;Not
                available&rdquo; and say why.
              </li>
              <li className="flex gap-2">
                <CircleCheck
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-brand-teal"
                />
                Every result shows the date it was measured. Results can change over time.
              </li>
            </ul>
          </article>
          <article className="rounded-2xl border border-slate-200 p-6 sm:p-8">
            <Badge tone="info" icon={<Bot aria-hidden="true" className="size-3.5" />}>
              AI suggestion
            </Badge>
            <h3 className="mt-4 text-xl font-semibold text-slate-900">Claude by Anthropic</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              <li className="flex gap-2">
                <CircleCheck
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-brand-teal"
                />
                Turns the measured issues into plain-language actions with the reason and business
                benefit.
              </li>
              <li className="flex gap-2">
                <CircleCheck
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-brand-teal"
                />
                Only sees the website address and its measured results, never your name or email.
              </li>
              <li className="flex gap-2">
                <CircleCheck
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-brand-teal"
                />
                Always labelled as AI. It can make mistakes, so treat it as expert advice to review.
              </li>
            </ul>
          </article>
        </div>
        <p className="mt-8 text-center text-sm text-slate-600">
          {ATTRIBUTION.footer}{" "}
          <Link
            href="/privacy"
            className="font-medium text-brand-teal-dark underline underline-offset-2"
          >
            Read our privacy notice
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section aria-labelledby="final-cta" className="bg-brand-mist py-16 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="rounded-3xl bg-brand-navy px-6 py-12 text-center text-white sm:px-12">
          <h2 id="final-cta" className="text-3xl font-semibold tracking-tight">
            Ready to see how your website performs?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">
            Get your free audit now. If you want help with the fixes, the team at {SITE.companyName}{" "}
            can follow up, only if you ask.
          </p>
          <Link
            href="#audit"
            className={buttonClasses({ variant: "inverse", size: "lg", className: "mt-8" })}
          >
            Run my free audit
            <ArrowRight aria-hidden="true" className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
