import Link from "next/link";
import { money } from "@/app/admin/format";
import { spaceName } from "@/components/admin/booking-table";
import { AdminIcon } from "@/components/admin/icon";
import { DataTable, RecordLink, Status, Thumb, type Column } from "@/components/admin/ui";
import { catalogCopy } from "@/i18n/admin/catalog";
import { adminCopy } from "@/i18n/admin/common";
import type { Locale } from "@/i18n/config";
import type { SpaceSort, SpaceView } from "@/modules/admin/catalog";
import { DEMO_LISTINGS } from "@/modules/demo/mode";
import { term } from "@/modules/taxonomy/data";

/** The public page of a space, or undefined while visitors can't open it: in demo mode the site shows only the demo listings. */
export const publicPage = (space: { slug: string; status: string }) => (space.status === "published" && !DEMO_LISTINGS ? `/spaces/${space.slug}` : undefined);

/** Spaces as a table: the catalog, or one partner's spaces (`hidePartner`). */
export function SpaceTable({ rows, label, locale, sorts, actions, hidePartner }: { rows: SpaceView[]; label: string; locale: Locale; sorts?: Record<SpaceSort, Column["sort"]>; actions?: boolean; hidePartner?: boolean }) {
  const [copy, t] = [adminCopy[locale], catalogCopy[locale]];
  const columns: (Column & { cell: (s: SpaceView) => React.ReactNode })[] = [
    { label: copy.col.space, sort: sorts?.title, cell: (s) => <div className="adm-lead"><Thumb src={s.cover} icon="spaces" /><span><RecordLink kind="space" id={s.id}>{spaceName(s, locale)}</RecordLink></span></div> },
    ...(hidePartner ? [] : [{ label: copy.col.partner, cell: (s: SpaceView) => (s.partner ? <RecordLink kind="partner" id={s.partner.id}>{s.partner.name}</RecordLink> : <span className="adm-muted">—</span>) }]),
    { label: t.location, cell: (s) => term(s.district)?.label[locale] ?? (s.district || "—") },
    { label: copy.col.rate, num: true, sort: sorts?.rate, cell: (s) => money(s.hourlyRate) },
    { label: copy.col.status, sort: sorts?.status, cell: (s) => <Status value={s.status} labels={copy.space} /> },
    ...(actions ? [{
      label: copy.col.actions,
      end: true,
      cell: (s: SpaceView) => {
        const page = publicPage(s);
        return <>
          {page && <a href={page} target="_blank" rel="noopener" aria-label={`${t.view}: ${spaceName(s, locale)}`} title={t.view} className="adm-icon"><AdminIcon name="site" /></a>}
          <Link href={`/admin/spaces/${s.id}/edit`} aria-label={`${copy.edit}: ${spaceName(s, locale)}`} title={copy.edit} className="adm-icon"><AdminIcon name="edit" /></Link>
        </>;
      },
    }] : []),
  ];
  return <DataTable label={label} columns={columns} rows={rows.map((s) => ({ id: s.id, cells: columns.map((c) => c.cell(s)) }))} />;
}
