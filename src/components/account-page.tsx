import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getUser } from "@/lib/auth";
import { getI18n, type I18n } from "@/lib/locale";

type User = NonNullable<Awaited<ReturnType<typeof getUser>>>;

/** Shared frame of the /account pages. Signed-out visitors go to sign-in and come back to `path`. Reads cookies: render inside <Suspense>. */
export async function AccountPage({ path, title, children }: { path: string; title: (copy: I18n["copy"]) => string; children: (i18n: I18n, user: User) => ReactNode }) {
  const [user, i18n] = await Promise.all([getUser(), getI18n()]);
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  return (
    <section className="min-h-[60vh] bg-bg px-pad py-14 text-fg md:py-20">
      <h1 id="account-title" tabIndex={-1} className="t-section outline-none">{title(i18n.copy)}</h1>
      {children(i18n, user)}
    </section>
  );
}

/** What an account page says while it has nothing to list. */
export function AccountEmpty({ text, cta }: { text: string; cta: string }) {
  return (
    <div className="mt-5 flex flex-col items-start gap-5">
      <p className="t-body max-w-[44ch] text-fg-muted">{text}</p>
      <Link href="/spaces" className="inline-flex min-h-11 items-center border-b border-accent text-accent transition-colors hover:text-fg">{cta}</Link>
    </div>
  );
}
