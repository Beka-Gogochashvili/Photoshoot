import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getUser } from "@/lib/auth";
import { getI18n } from "@/lib/locale";

/** Shared body of /sign-in and /sign-up. Request-time (cookies, ?next=): render inside <Suspense>. */
export async function AuthPage({ mode, searchParams }: { mode: "sign-in" | "sign-up"; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { next: raw } = await searchParams;
  const next = typeof raw === "string" && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : "/";
  if (await getUser()) redirect(next);
  const { copy } = await getI18n();
  const a = copy.auth;
  return (
    <section className="flex min-h-[70vh] flex-col items-start justify-center bg-bg px-pad py-16 text-fg md:py-20">
      <h1 className="font-editorial t-lg">{mode === "sign-up" ? a.signUpTitle : a.signInTitle}</h1>
      <AuthForm mode={mode} copy={a} next={next} />
    </section>
  );
}
