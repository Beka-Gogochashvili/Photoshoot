import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { setLocale } from "@/app/actions";
import { AdminAction } from "@/components/admin/action";
import { DatabaseTables } from "@/components/admin/database-tables";
import { AdminIcon } from "@/components/admin/icon";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { Details, Heading } from "@/components/admin/ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { adminCopy } from "@/i18n/admin/common";
import { peopleCopy } from "@/i18n/admin/people";
import { googleEnabled } from "@/lib/auth";
import { uploadsEnabled } from "@/lib/cloudinary";
import { isConnected } from "@/modules/admin/access";
import { databaseAnswers, otherSessions } from "@/modules/admin/people";
import { endOtherSessions } from "@/modules/admin/people-actions";

export const metadata: Metadata = { title: "Settings · Admin", robots: { index: false } };

/** The last line of a list needs no rule under it inside a panel. */
const PANEL = "adm-panel [&_.adm-receipt]:my-0! [&_.adm-receipt>div:last-child]:border-0! [&_.adm-receipt>div:last-child]:pb-0!";

export default function Page() {
  return <Suspense fallback={<AdminSkeleton />}><Settings /></Suspense>;
}

async function Settings() {
  const i18n = await requireAdmin("/admin/settings");
  const { locale, copy: site } = i18n;
  const [copy, texts] = [adminCopy[locale], peopleCopy[locale].settings];
  const [others, database, bookings, payments, disputes] = await Promise.all([otherSessions(), databaseAnswers(), isConnected("bookings"), isConnected("payments"), isConnected("disputes")]);
  // Only whether each one is set up: no names, addresses or keys.
  const services: [string, boolean][] = [[texts.database, database], [texts.uploads, uploadsEnabled], [texts.google, googleEnabled], [copy.nav.bookings, bookings], [texts.payments, payments], [copy.nav.disputes, disputes]];
  return (
    <AdminPage title={copy.nav.settings}>
      <div className="adm-two">
        <div className="grid gap-6">
          <section className={PANEL}>
            <Heading>{texts.interface}</Heading>
            <Details items={[
              { label: texts.language, value: (
                <form action={setLocale} className="adm-tools">
                  {([["ka", "ქართული"], ["en", "English"]] as const).map(([value, name]) => (
                    <button key={value} type="submit" name="locale" value={value} lang={value} aria-pressed={value === locale} className="adm-btn">{value === locale && <AdminIcon name="check" size={16} />}{name}</button>
                  ))}
                </form>
              ) },
              { label: texts.theme, value: <ThemeToggle label={site.nav.theme} /> },
            ]} />
          </section>
          <section className={PANEL}>
            <Heading>{texts.account}</Heading>
            <Details items={[
              { label: texts.profile, value: <Link href="/account" aria-label={`${texts.open}: ${texts.account}`} className="adm-btn">{texts.open}</Link> },
              { label: `${texts.others}: ${others}`, value: others > 0 && <AdminAction action={endOtherSessions} label={texts.endOthers} question={texts.endOthersConfirm} cancel={copy.cancel} pendingLabel={site.admin.working} done={texts.othersEnded} errors={site.admin.errors} focus="admin-title" /> },
            ]} />
          </section>
        </div>
        <div className="grid gap-6">
          <section className={PANEL}>
            <Heading>{texts.services}</Heading>
            <Details items={services.map(([label, on]) => ({ label, value: <span className="adm-status" data-tone={on ? "ok" : undefined}>{on ? texts.connected : texts.notConnected}</span> }))} />
          </section>
          <section className={PANEL}>
            <Heading>{texts.rules}</Heading>
            <p className="adm-muted text-sm">{texts.rulesNote}</p>
          </section>
        </div>
      </div>
      <section className="adm-section">
        <Heading>{i18n.copy.admin.tables}</Heading>
        <Suspense fallback={<div aria-hidden="true" className="grid min-h-80 content-start gap-7 pt-4">{[90, 80, 85, 75, 80, 70].map((w, i) => <span key={i} className="adm-bone" style={{ width: `${w}%` }} />)}</div>}><DatabaseTables i18n={i18n} /></Suspense>
      </section>
    </AdminPage>
  );
}
