"use client";

import { ChevronDown, Lock, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { DATA_NOTICE } from "@/config/site";
import { AuditProgress } from "@/features/audit/components/audit-progress";
import {
  auditContactSchema,
  createAuditSchema,
  type CreateAuditInput,
} from "@/features/audit/audit.schema";
import type { CreateAuditResult } from "@/features/audit/audit.types";
import { apiRequest } from "@/lib/api-client";
import type { ApiFailure } from "@/lib/api-types";
import { isRetryable, type ErrorCode } from "@/lib/errors";
import { cn } from "@/lib/utils";

type FormValues = {
  url: string;
  name: string;
  email: string;
  businessName: string;
  consent: boolean;
};

/** Keyed by field name ("url", "email", "consent", "contact"…), first message only. */
type FormErrors = Partial<Record<string, string>>;
type Phase = "idle" | "submitting" | "redirecting";
type Banner = { code: ErrorCode; message: string };

const INITIAL_VALUES: FormValues = {
  url: "",
  name: "",
  email: "",
  businessName: "",
  consent: false,
};
const URL_ERROR_CODES: readonly ErrorCode[] = ["INVALID_URL", "BLOCKED_URL"];
const PROGRESS_TICK_MS = 1_000;

function hasContactDetails(values: FormValues): boolean {
  return Boolean(
    values.name.trim() || values.email.trim() || values.businessName.trim() || values.consent,
  );
}

function firstErrors(fieldErrors: Record<string, string[] | undefined>): FormErrors {
  const errors: FormErrors = {};
  for (const [key, messages] of Object.entries(fieldErrors)) {
    if (messages?.[0]) errors[key] = messages[0];
  }
  return errors;
}

/** Client-side checks with the shared schemas. The server validates again. */
function validate(values: FormValues): { input: CreateAuditInput | null; errors: FormErrors } {
  const errors: FormErrors = {};
  const url = createAuditSchema.shape.url.safeParse(values.url);
  if (!url.success) errors.url = url.error.issues[0]?.message;

  let contact: CreateAuditInput["contact"];
  if (hasContactDetails(values)) {
    const parsed = auditContactSchema.safeParse({
      name: values.name.trim() || undefined,
      email: values.email.trim(),
      businessName: values.businessName.trim() || undefined,
      consent: values.consent,
    });
    if (parsed.success) contact = parsed.data;
    else Object.assign(errors, firstErrors(z.flattenError(parsed.error).fieldErrors));
  }

  if (Object.keys(errors).length > 0 || !url.success) return { input: null, errors };
  return { input: { url: url.data, contact }, errors };
}

export function AuditForm() {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [banner, setBanner] = useState<Banner | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const urlRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  const isBusy = phase !== "idle";

  useEffect(() => {
    if (phase !== "submitting") return;
    const startedAt = Date.now();
    const timer = setInterval(() => setElapsedMs(Date.now() - startedAt), PROGRESS_TICK_MS);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (banner) bannerRef.current?.focus();
  }, [banner]);

  // Next.js keeps visited pages mounted but hidden; reset so "Back" shows a usable form.
  useLayoutEffect(() => () => setPhase("idle"), []);

  function updateValue<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function showFieldErrors(nextErrors: FormErrors) {
    setErrors(nextErrors);
    const hasContactError = Boolean(
      nextErrors.name ||
      nextErrors.email ||
      nextErrors.businessName ||
      nextErrors.consent ||
      nextErrors.contact,
    );
    if (hasContactError) setIsContactOpen(true);
    if (nextErrors.url) urlRef.current?.focus();
    else if (hasContactError) requestAnimationFrame(() => emailRef.current?.focus());
  }

  function handleFailure(error: ApiFailure["error"]) {
    if (URL_ERROR_CODES.includes(error.code)) {
      showFieldErrors({ url: error.message });
      return;
    }
    if (error.code === "VALIDATION_ERROR") {
      const serverErrors = firstErrors(error.fieldErrors ?? {});
      showFieldErrors(Object.keys(serverErrors).length > 0 ? serverErrors : { url: error.message });
      return;
    }
    setBanner({ code: error.code, message: error.message });
  }

  async function submit() {
    if (isBusy) return;
    const { input, errors: clientErrors } = validate(values);
    setBanner(null);
    if (!input) {
      showFieldErrors(clientErrors);
      return;
    }
    setErrors({});
    setElapsedMs(0);
    setPhase("submitting");

    const response = await apiRequest<CreateAuditResult>("/api/audits", {
      method: "POST",
      body: input,
    });
    if (response.ok) {
      setPhase("redirecting");
      const query = response.data.leadId ? "?followUp=requested" : "";
      router.push(`/audit/${response.data.auditId}${query}`);
      return;
    }
    setPhase("idle");
    handleFailure(response.error);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  return (
    <div className="rounded-2xl border-t-4 border-brand-gold-bright bg-white p-5 text-slate-900 shadow-2xl ring-1 ring-black/5 sm:p-7">
      <h2 className="text-2xl font-semibold text-brand-navy">Run a free website audit</h2>
      <p className="mt-1 text-sm text-slate-600">
        Mobile and desktop tests, explained in plain language.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4" aria-busy={isBusy}>
        {banner ? (
          <div ref={bannerRef} tabIndex={-1}>
            <Alert
              variant={
                banner.code === "RATE_LIMITED" || banner.code === "PAGESPEED_QUOTA"
                  ? "warning"
                  : "error"
              }
              title="The audit didn't finish"
              action={
                isRetryable(banner.code) ? (
                  <Button size="sm" variant="secondary" onClick={() => void submit()}>
                    <RotateCcw aria-hidden="true" className="size-4" />
                    Try again
                  </Button>
                ) : null
              }
            >
              {banner.message}
            </Alert>
          </div>
        ) : null}

        <fieldset disabled={isBusy} className="space-y-4">
          <legend className="sr-only">Website to audit</legend>
          <Field
            id="audit-url"
            label="Website address"
            error={errors.url}
            hint="For example: yourbusiness.com or https://yourbusiness.com/pricing"
          >
            {(control) => (
              <Input
                {...control}
                ref={urlRef}
                name="url"
                type="text"
                inputMode="url"
                autoComplete="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://yourbusiness.com"
                className="h-12 text-base"
                value={values.url}
                onChange={(event) => updateValue("url", event.target.value)}
              />
            )}
          </Field>

          <div className="rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setIsContactOpen((open) => !open)}
              aria-expanded={isContactOpen}
              aria-controls="audit-follow-up-fields"
              className="flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <span>
                Want a free follow-up?{" "}
                <span className="font-normal text-slate-600">(optional)</span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "size-4 shrink-0 transition-transform",
                  isContactOpen && "rotate-180",
                )}
              />
            </button>
            <div
              id="audit-follow-up-fields"
              hidden={!isContactOpen}
              className="space-y-4 border-t border-slate-200 px-4 py-4"
            >
              <p className="text-sm text-slate-600">
                Leave your details and a specialist will email you a short plan for this website.
                Skip this to stay anonymous.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="audit-name" label="Your name" isOptional error={errors.name}>
                  {(control) => (
                    <Input
                      {...control}
                      name="name"
                      autoComplete="name"
                      value={values.name}
                      onChange={(event) => updateValue("name", event.target.value)}
                    />
                  )}
                </Field>
                <Field
                  id="audit-business"
                  label="Business name"
                  isOptional
                  error={errors.businessName}
                >
                  {(control) => (
                    <Input
                      {...control}
                      name="businessName"
                      autoComplete="organization"
                      value={values.businessName}
                      onChange={(event) => updateValue("businessName", event.target.value)}
                    />
                  )}
                </Field>
              </div>
              <Field
                id="audit-email"
                label="Email"
                error={errors.email}
                hint="Required only if you want a follow-up."
              >
                {(control) => (
                  <Input
                    {...control}
                    ref={emailRef}
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={(event) => updateValue("email", event.target.value)}
                  />
                )}
              </Field>
              <Checkbox
                id="audit-consent"
                name="consent"
                checked={values.consent}
                onChange={(event) => updateValue("consent", event.target.checked)}
                error={errors.consent}
                label="Yes, you may contact me about this audit."
                description="We use your details only for this follow-up. You can ask us to delete them at any time."
              />
              <FieldError id="audit-contact-error" message={errors.contact} />
            </div>
          </div>
        </fieldset>

        {phase === "submitting" ? <AuditProgress elapsedMs={elapsedMs} /> : null}
        {phase === "redirecting" ? (
          <p role="status" className="text-sm font-medium text-brand-gold-dark">
            Done! Opening your results…
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" isLoading={isBusy}>
          {isBusy ? null : <Search aria-hidden="true" className="size-5" />}
          {isBusy ? "Analysing your website…" : "Analyse my website"}
        </Button>

        <p className="flex gap-2 text-xs leading-relaxed text-slate-600">
          <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>
            {DATA_NOTICE.short}{" "}
            <Link
              href="/privacy"
              className="font-medium text-brand-gold-dark underline underline-offset-2"
            >
              Privacy notice
            </Link>
          </span>
        </p>
      </form>
    </div>
  );
}
