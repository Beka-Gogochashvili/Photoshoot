import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import en from "@/i18n/dictionaries/en.json";
import { getAdmin, getUser } from "@/lib/auth";
import { getI18n, type I18n } from "@/lib/locale";
import { collectionNames, isCollection, type CollectionName } from "@/modules/admin/collections";

/** First line of every admin page: signed-out visitors go to sign-in and come back to `path`, everyone but admins gets a 404. */
export async function requireAdmin(path: string) {
  if (!(await getUser())) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  if (!(await getAdmin())) notFound();
  return getI18n();
}

/** Browser-tab title, in English like the other pages. */
export const adminMetadata = (name: string, prefix = ""): Metadata => ({
  title: `${prefix}${isCollection(name) ? en.admin.collections[name] : "Not found"} · Admin`,
  robots: { index: false },
});

/** Admin navigation, title and content. `exact`: this page is the table (or dashboard) itself, not a page below it. */
export function AdminPage({ i18n: { copy: { admin: copy } }, current, exact, title, children }: { i18n: I18n; current: CollectionName | "dashboard"; exact?: boolean; title: string; children: ReactNode }) {
  const links = [["dashboard", "/admin", copy.dashboard], ...collectionNames.map((name) => [name, `/admin/${name}`, copy.collections[name]])];
  return (
    <section className="min-h-[60vh] bg-bg px-pad pt-5 pb-14 text-fg md:pb-20">
      <nav aria-label={copy.title} className="border-b border-line pb-2">
        <ul className="flex flex-wrap gap-x-5 text-[15px]">
          {links.map(([key, href, label]) => (
            <li key={key}>
              <Link
                href={href}
                aria-current={key === current ? (exact ? "page" : "true") : undefined}
                className={`inline-flex min-h-11 items-center transition-colors ${key === current ? "text-fg underline decoration-accent underline-offset-[6px]" : "text-fg-muted hover:text-accent"}`}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <h1 className="t-section mt-8 [overflow-wrap:anywhere]">{title}</h1>
      {children}
    </section>
  );
}
