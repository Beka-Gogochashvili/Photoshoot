import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { setLocale } from "@/app/actions";
import { AdminFrame } from "@/components/admin/frame";
import { AdminIcon } from "@/components/admin/icon";
import { AdminSkeleton } from "@/components/admin/page";
import { RecordDialog } from "@/components/admin/record-dialog";
import { AdminSearch } from "@/components/admin/search";
import { Toast } from "@/components/admin/toast";
import { Avatar } from "@/components/admin/ui";
import { RouteScope } from "@/components/route-scope";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { adminCopy } from "@/i18n/admin/common";
import { reportsCopy } from "@/i18n/admin/reports";
import { getI18n } from "@/lib/locale";
import { currentAdmin } from "@/modules/admin/access";
import { openRecord } from "@/modules/admin/open-record";
import { waitingPhotos } from "@/modules/admin/repository";
import "../styles/admin.css";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<><RouteScope name="admin" /><div className="adm"><div className="adm-shell"><div className="adm-top" /><div className="adm-side" /><AdminSkeleton /></div></div></>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

/** Draws the panel for admins only. Everyone else gets the bare page, which sends them to sign-in or says "not found" (requireAdmin). */
async function Shell({ children }: { children: ReactNode }) {
  const user = await currentAdmin();
  if (!user) return children;
  const [{ locale, copy: site }, jar] = await Promise.all([getI18n(), cookies()]);
  const copy = adminCopy[locale];
  const { nav, shell } = copy;
  const other = locale === "ka" ? "en" : "ka";
  return (
    <>
      <RouteScope name="admin" />
      <AdminFrame
        mini={jar.get("admin-rail")?.value === "mini"}
        labels={{ ...shell, skip: site.nav.skip, nav: site.admin.title }}
        groups={[
          { title: nav.administration, items: [
            { href: "/admin", label: nav.overview, icon: "overview" },
            { href: "/admin/bookings", label: nav.bookings, icon: "bookings" },
            { href: "/admin/finances", label: nav.finances, icon: "finances" },
            { href: "/admin/moderation", label: nav.moderation, icon: "photo", count: <Suspense><Waiting label={copy.photo.pending} /></Suspense> },
          ] },
          { title: nav.management, items: [
            { href: "/admin/spaces", also: "/admin/partners", label: nav.catalog, icon: "spaces" },
            { href: "/admin/shootPhotos", label: nav.shootPhotos, icon: "shoot" },
            { href: "/admin/disputes", label: nav.disputes, icon: "disputes" },
            { href: "/admin/activity", label: nav.activity, icon: "clock" },
            { href: "/admin/reports", label: nav.reports, icon: "reports" },
            { href: "/admin/settings", label: nav.settings, icon: "settings" },
          ] },
          { title: nav.people, items: [
            { href: "/admin/user", label: nav.user, icon: "users" },
            { href: "/admin/session", label: nav.session, icon: "sessions" },
            { href: "/admin/account", label: nav.account, icon: "accounts" },
            { href: "/admin/verification", label: nav.verification, icon: "verification" },
          ] },
        ]}
        identity={<div className="adm-who"><Avatar name={user.name} image={user.image} size={31} /><span><strong>{user.name}</strong><small>{shell.administrator}</small></span></div>}
        tools={<>
          <AdminSearch copy={copy} texts={reportsCopy[locale].search} />
          <ThemeToggle label={site.nav.theme} />
          <form action={setLocale}><button type="submit" name="locale" value={other} lang={other} aria-label={shell.switchLanguage} title={shell.switchLanguage} className="adm-textbtn">{other.toUpperCase()}</button></form>
          <details data-pop className="adm-me">
            <summary aria-label={shell.profile} title={user.email}><Avatar name={user.name} image={user.image} /></summary>
            <div className="adm-pop">
              <div className="adm-who"><Avatar name={user.name} image={user.image} /><span><strong>{user.name}</strong><small>{user.email}</small></span></div>
              <Link href="/account" className="adm-item"><AdminIcon name="person" size={17} /><span>{shell.myAccount}</span></Link>
              <Link href="/" className="adm-item"><AdminIcon name="site" size={17} /><span>{shell.site}</span></Link>
              <Link href="/admin/settings" className="adm-item"><AdminIcon name="settings" size={17} /><span>{nav.settings}</span></Link>
              <SignOutButton label={site.auth.signOut} pendingLabel={site.auth.pending} failed={site.auth.signOutFailed} className="adm-item" />
            </div>
          </details>
        </>}
      >
        {children}
      </AdminFrame>
      <Suspense><div className="adm-layer"><RecordDialog open={openRecord} copy={{ close: copy.close, notFound: copy.notFound, loadFailed: copy.loadFailed, retry: copy.retry, shell }} /></div></Suspense>
      <Toast />
    </>
  );
}

/** On its own, so the page doesn't wait for this number. When it can't be read it is left out: an error in the layout would replace the whole panel. */
async function Waiting({ label }: { label: string }) {
  const count = await waitingPhotos().catch((error) => { console.error("admin photo count failed", error); return 0; });
  return count > 0 && <span title={label} className="adm-count">{count}<span className="sr-only"> {label}</span></span>;
}
