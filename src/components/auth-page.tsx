import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getUser, googleEnabled } from "@/lib/auth";
import { getI18n } from "@/lib/locale";
import { signInWithGoogle } from "@/modules/auth/actions";
import { safeNext } from "@/modules/auth/next-path";

/** Shared body of /sign-in and /sign-up. Request-time (cookies, ?next=): render inside <Suspense>. */
export async function AuthPage({ mode, searchParams }: { mode: "sign-in" | "sign-up"; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getUser()) redirect(next);
  const { copy } = await getI18n();
  const a = copy.auth;
  // ?error= comes from a failed Google return, or from the rate limit ("too_many"). "access_denied": the person cancelled, so nothing to report.
  const initialError = !params.error || params.error === "access_denied" ? undefined : params.error === "account_not_linked" ? "notLinked" : params.error === "too_many" ? "tooMany" : "failed";
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center bg-bg px-pad py-16 text-fg md:py-20">
      <h1 className="t-section">{mode === "sign-up" ? a.signUpTitle : a.signInTitle}</h1>
      <div className="mt-8 flex w-full max-w-[26rem] flex-col gap-5">
        {googleEnabled && (
          <>
            <form action={signInWithGoogle}>
              <input type="hidden" name="next" value={next} />
              <button
                type="submit"
                className="flex min-h-12 w-full items-center justify-center gap-3 rounded-control border border-line-strong bg-surface px-5 text-base font-medium text-fg transition-colors hover:border-accent active:brightness-[0.92]"
              >
                <GoogleMark />
                {a.google}
              </button>
            </form>
            <p className="flex items-center gap-4 text-sm text-fg-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{a.or}</p>
          </>
        )}
        <AuthForm mode={mode} copy={a} next={next} initialError={initialError} />
      </div>
    </section>
  );
}

/** Google's logo in its own colours: their branding rules don't allow recolouring it. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
