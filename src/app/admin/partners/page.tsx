import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Toolbar } from "@/components/admin/controls";
import { AdminIcon } from "@/components/admin/icon";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { DataTable, Empty, Pager, RecordLink, Status, Tabs, withParams } from "@/components/admin/ui";
import { catalogCopy } from "@/i18n/admin/catalog";
import { adminCopy } from "@/i18n/admin/common";
import { listPartners, owed } from "@/modules/admin/catalog";
import { PARTNER_STATUSES } from "@/modules/admin/records";

type Props = PageProps<"/admin/partners">;

export const metadata: Metadata = { title: "Partners · Admin", robots: { index: false } };

export default function Page(props: Props) {
  return <Suspense fallback={<AdminSkeleton />}><Partners {...props} /></Suspense>;
}

async function Partners({ searchParams }: Props) {
  const { locale } = await requireAdmin("/admin/partners");
  const [copy, t, search] = [adminCopy[locale], catalogCopy[locale], await searchParams];
  const { rows, total, page, pages, filtered } = await listPartners(search);
  const { col } = copy;
  const path = "/admin/partners";
  return (
    <AdminPage title={copy.nav.catalog} actions={<Link href={`${path}/new`} className="adm-btn" data-kind="main"><AdminIcon name="add" size={16} />{t.addPartner}</Link>}>
      <Tabs label={copy.nav.catalog} items={[{ href: "/admin/spaces", label: copy.nav.spaces, active: false }, { href: path, label: copy.nav.partners, active: true }]} />
      {total === 0 && !filtered ? <Empty icon="users" title={t.noPartners}><p>{t.noPartnersHint}</p></Empty> : <>
        <Toolbar copy={copy} fields={[{ name: "q", label: copy.search }, { name: "status", label: col.status, options: PARTNER_STATUSES.map((s) => ({ value: s, label: copy.partner[s] })) }]} />
        {rows.length ? (
          <DataTable
            label={copy.nav.partners}
            columns={[{ label: col.partner }, { label: t.contact }, { label: col.spaces, num: true }, { label: col.bookings, num: true }, { label: col.due, num: true }, { label: col.status }, { label: col.actions, end: true }]}
            rows={rows.map((p) => ({ id: p.id, cells: [
              <><RecordLink kind="partner" id={p.id}>{p.name}</RecordLink>{p.contactName && <span className="adm-sub">{p.contactName}</span>}</>,
              <>{p.email}{p.phone && <span className="adm-sub">{p.phone}</span>}</>,
              p.spaces,
              p.bookings ?? "—",
              owed(p.entries),
              <Status key="status" value={p.status} labels={copy.partner} />,
              <Link key="edit" href={`${path}/${p.id}/edit`} aria-label={`${copy.edit}: ${p.name}`} title={copy.edit} className="adm-icon"><AdminIcon name="edit" /></Link>,
            ] }))}
          />
        ) : <Empty icon="search" title={copy.noResults}><p>{copy.noResultsHint}</p><Link href={path} className="adm-btn">{copy.clear}</Link></Empty>}
        <Pager total={total} page={page} pages={pages} href={(n) => withParams(path, search, { page: n })} copy={copy} />
      </>}
    </AdminPage>
  );
}
