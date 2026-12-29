import Link from "next/link";
import { formatDate, tableHref } from "@/app/admin/format";
import { DataTable } from "@/components/admin/ui";
import type { I18n } from "@/lib/locale";
import { COLLECTIONS, type Collection } from "@/modules/admin/collections";
import { collectionStats } from "@/modules/admin/repository";
import { term } from "@/modules/taxonomy/data";

/** Every table the panel edits: how much is in it and how it divides. */
export async function DatabaseTables({ i18n: { locale, copy: { admin: copy } } }: { i18n: I18n }) {
  const none = <span className="adm-muted">—</span>;
  const rows = (await collectionStats()).map(({ name, count, newThisWeek, latest, breakdown }) => {
    const field = (COLLECTIONS[name] as Collection).breakdown;
    return {
      id: name,
      cells: [
        <Link key="name" href={`/admin/${name}`} className="adm-jump">{copy.collections[name]}</Link>,
        count,
        newThisWeek ?? none,
        field && breakdown.length ? (
          <span key="split" className="flex flex-wrap gap-x-4">
            {breakdown.map((b) => <Link key={b.value} href={tableHref(name, { filters: { [field]: b.value } })} className="adm-jump">{(copy.values as Record<string, string>)[b.value] ?? term(b.value)?.label[locale] ?? b.value} <span className="adm-muted">{b.count}</span></Link>)}
          </span>
        ) : none,
        latest ? <span key="latest" className="whitespace-nowrap">{formatDate(latest, locale)}</span> : none,
      ],
    };
  });
  return <DataTable label={copy.tables} columns={[{ label: copy.table }, { label: copy.count, num: true }, { label: copy.newThisWeek, num: true }, { label: copy.split }, { label: copy.latest }]} rows={rows} />;
}
