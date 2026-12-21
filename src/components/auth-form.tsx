"use client";

import Link from "next/link";
import { useActionState } from "react";
import type en from "@/i18n/dictionaries/en.json";
import { signIn, signUp, type AuthState } from "@/modules/auth/actions";

type Copy = (typeof en)["auth"];

const input =
  "mt-1.5 block min-h-12 w-full border border-line-strong bg-surface px-3 text-base text-fg outline-none transition-colors focus-visible:border-accent focus-visible:ring-1 focus-visible:ring-accent aria-invalid:border-accent";

/** Sign-in and sign-up form. Works without JavaScript (plain form post to the Server Action). */
export function AuthForm({ mode, copy, next }: { mode: "sign-in" | "sign-up"; copy: Copy; next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "sign-up" ? signUp : signIn, undefined);
  const error = state?.error;
  const nameBad = error === "input";
  const emailBad = error === "input" || error === "exists" || error === "credentials";
  const passwordBad = error === "weak" || error === "credentials";
  const switchHref = `${mode === "sign-up" ? "/sign-in" : "/sign-up"}${next === "/" ? "" : `?next=${encodeURIComponent(next)}`}`;

  return (
    <form action={action} noValidate className="mt-8 flex w-full max-w-[26rem] flex-col gap-5" aria-describedby={error ? "auth-error" : undefined}>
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
        className="mt-1 inline-flex min-h-12 items-center justify-center bg-[var(--cta)] px-6 text-base text-[var(--on-cta)] transition-colors hover:bg-[var(--cta-hover)] disabled:opacity-60"
      >
        {pending ? copy.pending : mode === "sign-up" ? copy.signUpCta : copy.signInCta}
      </button>
      <p className="text-[15px] text-fg-muted">
        {mode === "sign-up" ? copy.haveAccount : copy.noAccount}{" "}
        <Link href={switchHref} className="text-accent underline underline-offset-4 hover:text-fg">
          {mode === "sign-up" ? copy.toSignIn : copy.toSignUp}
        </Link>
      </p>
    </form>
  );
}
