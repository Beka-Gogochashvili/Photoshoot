import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminIcon } from "@/components/admin/icon";
import en from "@/i18n/dictionaries/en.json";
import { getUser } from "@/lib/auth";
import { getI18n } from "@/lib/locale";
import { isCollection } from "@/modules/admin/collections";
import { currentAdmin } from "@/modules/admin/access";

/** First line of every admin page: signed-out visitors go to sign-in and come back to `path`, everyone but admins gets a 404. */
export async function requireAdmin(path: string) {
  if (!(await getUser())) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  if (!(await currentAdmin())) notFound();
  return getI18n();
}

/** Browser-tab title, in English like the other pages. */
export const adminMetadata = (name: string, prefix = ""): Metadata => ({
  title: `${prefix}${isCollection(name) ? en.admin.collections[name] : "Not found"} · Admin`,
  robots: { index: false },
});

/** Title, actions and content; the navigation is in the layout. `note`: a line under the title. `parent`: the table this page belongs to. `fill`: the page is as high as the window. */
export function AdminPage({ title, note, parent, actions, fill, children }: { title: string; note?: ReactNode; parent?: { href: string; label: string }; actions?: ReactNode; fill?: boolean; children: ReactNode }) {
  return (
    <section className="adm-page" data-fill={fill || undefined}>
      <div className="adm-head">
        <div>
          {parent && <Link href={parent.href} className="adm-crumb"><AdminIcon name="left" size={14} />{parent.label}</Link>}
          <h1 id="admin-title" tabIndex={-1}>{title}</h1>
          {note && <p>{note}</p>}
        </div>
        {actions && <div className="adm-tools">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** Stands in for a page while its data loads. */
export function AdminSkeleton() {
  return (
    <div className="adm-page" aria-hidden="true">
      <div className="adm-head"><div className="adm-bone h-6! w-48 flex-none!" /></div>
      <div className="grid gap-[30px] pt-4">
        {[72, 58, 80, 64, 76, 54, 68].map((width) => <div key={width} className="adm-bone" style={{ width: `${width}%` }} />)}
      </div>
    </div>
  );
}
