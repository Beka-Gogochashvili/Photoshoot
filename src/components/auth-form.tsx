"use client";

import Link from "next/link";
import { useActionState } from "react";
import type en from "@/i18n/dictionaries/en.json";
import { signIn, signUp, type AuthError, type AuthState } from "@/modules/auth/actions";

export type AuthCopy = (typeof en)["auth"];

const input =
  "mt-1.5 block min-h-12 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-fg outline-none transition-colors focus-visible:border-accent focus-visible:ring-1 focus-visible:ring-accent aria-invalid:border-accent";

/** Sign-in and sign-up form. Works without JavaScript (plain form post to the Server Action). */
export function AuthForm({ mode, copy, next, initialError }: { mode: "sign-in" | "sign-up"; copy: AuthCopy; next: string; initialError?: AuthError }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "sign-up" ? signUp : signIn, initialError && { error: initialError });
  const error = state?.error;
  const nameBad = error === "input";
  const emailBad = error === "input" || error === "exists" || error === "credentials";
  const passwordBad = error === "weak" || error === "credentials";
  const switchHref = `${mode === "sign-up" ? "/sign-in" : "/sign-up"}${next === "/" ? "" : `?next=${encodeURIComponent(next)}`}`;

  return (
    <form action={action} noValidate className="flex w-full max-w-[26rem] flex-col gap-5" aria-describedby={error ? "auth-error" : undefined}>
      <input type="hidden" name="next" value={next} />
      {error && (
        <p id="auth-error" role="alert" className="border-l-2 border-accent pl-3 text-[15px] text-fg">
          {copy.errors[error]}
        </p>
      )}
      {mode === "sign-up" && (
        <label className="text-sm text-fg-muted">
          {copy.name}
          <input name="name" type="text" required autoComplete="name" maxLength={80} defaultValue={state?.name} aria-invalid={nameBad || undefined} className={input} />
        </label>
      )}
      <label className="text-sm text-fg-muted">
        {copy.email}
        <input name="email" type="email" required autoComplete="email" inputMode="email" defaultValue={state?.email} aria-invalid={emailBad || undefined} className={input} />
      </label>
      <label className="text-sm text-fg-muted">
        {copy.password}
        <input
          name="password"
          type="password"
          required
          minLength={mode === "sign-up" ? 8 : undefined}
          maxLength={128}
          autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
          aria-invalid={passwordBad || undefined}
          aria-describedby={mode === "sign-up" ? "password-hint" : undefined}
          className={input}
        />
        {mode === "sign-up" && (
          <span id="password-hint" className="mt-1.5 block text-xs">
            {copy.passwordHint}
          </span>
        )}
      </label>
      <button
        type="submit"
        disabled={pending}
        className="btn mt-1"
      >
        {pending ? copy.pending : mode === "sign-up" ? copy.signUpCta : copy.signInCta}
      </button>
      <p className="text-[15px] text-fg-muted">
        {mode === "sign-up" ? copy.haveAccount : copy.noAccount}{" "}
        <Link href={switchHref} className="inline-flex min-h-11 items-center text-accent underline underline-offset-4 transition-colors hover:text-fg">
          {mode === "sign-up" ? copy.toSignIn : copy.toSignUp}
        </Link>
      </p>
    </form>
  );
}
