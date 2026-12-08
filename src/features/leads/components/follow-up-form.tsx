"use client";

import { CircleCheck, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DATA_NOTICE, SITE } from "@/config/site";
import { createLeadSchema } from "@/features/leads/leads.schema";
import type { CreateLeadResult } from "@/features/leads/leads.types";
import { apiRequest } from "@/lib/api-client";
import type { ApiFailure } from "@/lib/api-types";

type FollowUpFormProps = {
  auditId: string;
  /** The visitor already asked for follow-up on the landing form. */
  isAlreadyRequested?: boolean;
};

type Values = {
  name: string;
  email: string;
  businessName: string;
  message: string;
  consent: boolean;
};
type Errors = Partial<Record<string, string>>;

const INITIAL_VALUES: Values = {
  name: "",
  email: "",
  businessName: "",
  message: "",
  consent: false,
};
const NEXT_STEPS = [
  "A specialist reviews your measured results and the AI suggestions.",
  "We email you a short, practical plan for the most important fixes.",
  "If it helps, we prepare a proposal with estimated cost and timeline. No obligation.",
] as const;

function firstErrors(fieldErrors: Record<string, string[] | undefined>): Errors {
  const errors: Errors = {};
  for (const [key, messages] of Object.entries(fieldErrors)) {
    if (messages?.[0]) errors[key] = messages[0];
  }
  return errors;
}

export function FollowUpForm({ auditId, isAlreadyRequested = false }: FollowUpFormProps) {
  const [values, setValues] = useState<Values>(INITIAL_VALUES);
  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState<ApiFailure["error"] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (submittedEmail) successRef.current?.focus();
  }, [submittedEmail]);

  function update<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function focusFirstInvalid() {
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setBanner(null);

    const parsed = createLeadSchema.safeParse({
      auditId,
      name: values.name.trim() || undefined,
      email: values.email.trim(),
      businessName: values.businessName.trim() || undefined,
      message: values.message.trim() || undefined,
      consent: values.consent,
    });
    if (!parsed.success) {
      setErrors(firstErrors(z.flattenError(parsed.error).fieldErrors));
      focusFirstInvalid();
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    const response = await apiRequest<CreateLeadResult>("/api/leads", {
      method: "POST",
      body: parsed.data,
    });
    setIsSubmitting(false);

    if (response.ok) {
      setSubmittedEmail(parsed.data.email);
      return;
    }
    if (response.error.code === "VALIDATION_ERROR" && response.error.fieldErrors) {
      setErrors(firstErrors(response.error.fieldErrors));
      focusFirstInvalid();
      return;
    }
    setBanner(response.error);
  }

  if (submittedEmail || isAlreadyRequested) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 sm:p-8">
        <div role="status" className="flex items-start gap-3">
          <CircleCheck aria-hidden="true" className="mt-1 size-6 shrink-0 text-emerald-700" />
          <div>
            <h2
              id="follow-up-title"
              ref={successRef}
              tabIndex={-1}
              className="text-xl font-semibold text-slate-900"
            >
              Thanks, your follow-up request is in
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              {submittedEmail
                ? `We'll reply to ${submittedEmail}.`
                : "You asked for a follow-up when you started this audit, so there's nothing more to do."}{" "}
              Here is what happens next:
            </p>
          </div>
        </div>
        <ol className="mt-5 space-y-3 sm:ml-9">
          {NEXT_STEPS.map((step, index) => (
            <li key={step} className="flex gap-3 text-sm text-slate-700">
              <span
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <p className="mt-5 text-xs text-slate-600 sm:ml-9">
          Changed your mind? Email {SITE.contactEmail} and we will delete your details.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <h2 id="follow-up-title" className="text-xl font-semibold text-slate-900">
          Want help with these fixes?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Ask for a free follow-up from {SITE.companyName}. A specialist will look at this audit and
          email you a short plan. No sales calls unless you ask for one.
        </p>
        <p className="mt-4 text-xs leading-relaxed text-slate-600">
          {DATA_NOTICE.short}{" "}
          <Link
            href="/privacy"
            className="font-medium text-brand-teal-dark underline underline-offset-2"
          >
            Privacy notice
          </Link>
        </p>
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
        aria-busy={isSubmitting}
      >
        {banner ? (
          <Alert
            variant={banner.code === "RATE_LIMITED" ? "warning" : "error"}
            title="We couldn't send your request"
          >
            {banner.message} Your details are still here.
          </Alert>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="follow-up-name" label="Your name" isOptional error={errors.name}>
            {(control) => (
              <Input
                {...control}
                autoComplete="name"
                value={values.name}
                onChange={(event) => update("name", event.target.value)}
              />
            )}
          </Field>
          <Field
            id="follow-up-business"
            label="Business name"
            isOptional
            error={errors.businessName}
          >
            {(control) => (
              <Input
                {...control}
                autoComplete="organization"
                value={values.businessName}
                onChange={(event) => update("businessName", event.target.value)}
              />
            )}
          </Field>
        </div>
        <Field id="follow-up-email" label="Email" error={errors.email}>
          {(control) => (
            <Input
              {...control}
              type="email"
              autoComplete="email"
              required
              value={values.email}
              onChange={(event) => update("email", event.target.value)}
            />
          )}
        </Field>
        <Field
          id="follow-up-message"
          label="Anything we should know?"
          isOptional
          error={errors.message}
          hint="For example: your goals, deadlines or the pages that matter most."
        >
          {(control) => (
            <Textarea
              {...control}
              rows={3}
              value={values.message}
              onChange={(event) => update("message", event.target.value)}
            />
          )}
        </Field>
        <Checkbox
          id="follow-up-consent"
          checked={values.consent}
          onChange={(event) => update("consent", event.target.checked)}
          error={errors.consent}
          label="Yes, you may contact me about this audit."
          description="We use your details only for this follow-up."
        />
        <Button type="submit" isLoading={isSubmitting} className="w-full sm:w-auto">
          {isSubmitting ? null : <Send aria-hidden="true" className="size-4" />}
          {isSubmitting ? "Sending…" : "Request my free follow-up"}
        </Button>
      </form>
    </div>
  );
}
