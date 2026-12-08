"use client";

import { Eye, EyeOff, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { loginSchema } from "@/features/auth/auth.schema";
import { AUTH_PATHS, type Session } from "@/features/auth/auth.types";
import { apiRequest } from "@/lib/api-client";
import type { ApiFailure } from "@/lib/api-types";

type Errors = Partial<Record<string, string>>;

/** One message for unknown email and wrong password, so the form never reveals which accounts exist. */
const WRONG_CREDENTIALS_MESSAGE = "Email or password is incorrect.";

function firstErrors(fieldErrors: Record<string, string[] | undefined>): Errors {
  const errors: Errors = {};
  for (const [key, messages] of Object.entries(fieldErrors)) {
    if (messages?.[0]) errors[key] = messages[0];
  }
  return errors;
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState<ApiFailure["error"] | null>(null);
  const [isPending, setIsPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Pages stay mounted (hidden) after navigation; reset so returning shows a usable form.
  useLayoutEffect(() => () => setIsPending(false), []);

  function focusFirstInvalid() {
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setBanner(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(firstErrors(z.flattenError(parsed.error).fieldErrors));
      focusFirstInvalid();
      return;
    }

    setErrors({});
    setIsPending(true);
    const response = await apiRequest<Session>("/api/auth/login", {
      method: "POST",
      body: parsed.data,
    });
    if (response.ok) {
      router.replace(AUTH_PATHS.home);
      return;
    }

    setIsPending(false);
    const { error } = response;
    if (error.code === "VALIDATION_ERROR" && error.fieldErrors) {
      setErrors(firstErrors(error.fieldErrors));
      focusFirstInvalid();
      return;
    }
    setBanner(
      error.code === "UNAUTHORIZED" ? { ...error, message: WRONG_CREDENTIALS_MESSAGE } : error,
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5"
      aria-busy={isPending}
    >
      {banner ? (
        <Alert
          variant={banner.code === "RATE_LIMITED" ? "warning" : "error"}
          title={banner.code === "RATE_LIMITED" ? "Too many attempts" : "Sign-in failed"}
        >
          {banner.message}
        </Alert>
      ) : null}

      <Field id="login-email" label="Email" error={errors.email}>
        {(control) => (
          <Input
            {...control}
            type="email"
            name="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        )}
      </Field>

      <Field id="login-password" label="Password" error={errors.password}>
        {(control) => (
          <div className="relative">
            <Input
              {...control}
              type={isPasswordVisible ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              className="pr-12"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button
              type="button"
              onClick={() => setIsPasswordVisible((visible) => !visible)}
              aria-pressed={isPasswordVisible}
              aria-label={isPasswordVisible ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              {isPasswordVisible ? (
                <EyeOff aria-hidden="true" className="size-5" />
              ) : (
                <Eye aria-hidden="true" className="size-5" />
              )}
            </button>
          </div>
        )}
      </Field>

      <Button type="submit" size="lg" className="w-full" isLoading={isPending}>
        {isPending ? null : <LogIn aria-hidden="true" className="size-5" />}
        {isPending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
