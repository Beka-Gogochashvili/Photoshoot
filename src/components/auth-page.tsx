import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/auth-panel";
import { getUser, googleEnabled } from "@/lib/auth";
import { getI18n } from "@/lib/locale";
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
      <AuthPanel mode={mode} copy={a} next={next} google={googleEnabled} initialError={initialError} />
    </section>
  );
}
