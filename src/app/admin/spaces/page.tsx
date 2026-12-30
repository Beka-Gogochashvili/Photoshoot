import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Toolbar } from "@/components/admin/controls";
import { AdminIcon } from "@/components/admin/icon";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { SpaceTable } from "@/components/admin/space-table";
import { Empty, Note, Pager, Tabs, withParams } from "@/components/admin/ui";
import { catalogCopy } from "@/i18n/admin/catalog";
import { adminCopy } from "@/i18n/admin/common";
import { fmt } from "@/i18n/format";
import { listCatalog, param, partnerName, spaceDistricts, type SpaceSort } from "@/modules/admin/catalog";
import { DEMO_LISTINGS } from "@/modules/demo/mode";
import { term } from "@/modules/taxonomy/data";

type Props = PageProps<"/admin/spaces">;

export const metadata: Metadata = { title: "Spaces · Admin", robots: { index: false } };

export default function Page(props: Props) {
  return <Suspense fallback={<AdminSkeleton />}><Spaces {...props} /></Suspense>;
}

async function Spaces({ searchParams }: Props) {
  const { locale, copy: site } = await requireAdmin("/admin/spaces");
  const [copy, t, search] = [adminCopy[locale], catalogCopy[locale], await searchParams];
  const partner = param(search, "partner");
  const [{ rows, total, page, pages, sort, dir, filtered }, districts, name] = await Promise.all([listCatalog(search, locale), spaceDistricts(), partner && partnerName(partner)]);
  const path = "/admin/spaces";
  const to = (change: Parameters<typeof withParams>[2]) => withParams(path, search, change);
  const sortBy = (key: SpaceSort) => ({ href: to({ sort: key, dir: sort === key && dir === "asc" ? "desc" : undefined }), dir: sort === key ? dir : undefined });
  const status = param(search, "status");
  const chip = fmt(t.partnerFilter, { name: name || t.unknownPartner });
  return (
    <AdminPage title={copy.nav.catalog} actions={<Link href={`${path}/new${name ? `?partner=${partner}` : ""}`} className="adm-btn" data-kind="main"><AdminIcon name="add" size={16} />{t.addSpace}</Link>}>
      <Tabs label={copy.nav.catalog} items={[{ href: path, label: copy.nav.spaces, active: true }, { href: "/admin/partners", label: copy.nav.partners, active: false }]} />
      {DEMO_LISTINGS && <Note>{site.admin.demoNote}</Note>}
      {total === 0 && !filtered ? <Empty icon="spaces" title={t.noSpaces}><p>{t.noSpacesHint}</p></Empty> : <>
        <Toolbar copy={copy} fields={[{ name: "q", label: copy.search }, { name: "district", label: t.location, options: districts.map((d) => ({ value: d, label: term(d)?.label[locale] ?? d })) }]}>
          {partner && <Link href={to({ partner: undefined })} scroll={false} aria-label={fmt(t.removeFilter, { name: chip })} className="adm-btn">{chip}<AdminIcon name="close" size={14} /></Link>}
        </Toolbar>
        <Tabs label={copy.col.status} items={(["", "published", "pending_review", "draft", "suspended", "archived"] as const).map((s) => ({ href: to({ status: s }), label: s ? copy.space[s] : copy.all, active: status === s }))} />
        {rows.length ? <SpaceTable rows={rows} label={copy.nav.spaces} locale={locale} sorts={{ title: sortBy("title"), rate: sortBy("rate"), status: sortBy("status") }} actions />
          : <Empty icon="search" title={copy.noResults}><p>{copy.noResultsHint}</p><Link href={path} className="adm-btn">{copy.clear}</Link></Empty>}
        <Pager total={total} page={page} pages={pages} href={(n) => to({ page: n })} copy={copy} />
      </>}
    </AdminPage>
  );
}
