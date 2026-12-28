import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminPage, requireAdmin } from "@/components/admin-page";
import { formatBytes, formatDate, tableHref } from "@/app/admin/format";
import type { I18n } from "@/lib/locale";
import { COLLECTIONS, type Collection, type CollectionStats } from "@/modules/admin/collections";
import { collectionStats } from "@/modules/admin/repository";

export const metadata: Metadata = { title: "Admin panel", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-bg" />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const i18n = await requireAdmin("/admin");
  const stats = await collectionStats();
  return (
    <AdminPage i18n={i18n} current="dashboard" exact title={i18n.copy.admin.dashboard}>
      <ul className="mt-8 border-b border-line">
        {stats.map((s) => <Entry key={s.name} stats={s} i18n={i18n} />)}
      </ul>
    </AdminPage>
  );
}

function Entry({ stats: { name, count, newThisWeek, latest, bytes, breakdown }, i18n: { locale, copy: { admin: copy } } }: { stats: CollectionStats; i18n: I18n }) {
  const number = (n: number) => n.toLocaleString(locale);
  const field = (COLLECTIONS[name] as Collection).breakdown;
  const figures = [
    [copy.count, number(count)],
    ...(newThisWeek === null ? [] : [[copy.newThisWeek, number(newThisWeek)]]),
    [copy.latest, latest ? formatDate(latest, locale) : "—"],
    [copy.size, bytes === null ? copy.unknown : formatBytes(bytes, locale)],
  ];
  const rest = count - breakdown.reduce((sum, b) => sum + b.count, 0);
  const shares = [...breakdown, ...(breakdown.length && rest > 0 ? [{ value: null, count: rest }] : [])];
  return (
    <li className="grid gap-x-10 gap-y-4 border-t border-line py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1.6fr)]">
      <div>
        <h2 className="t-item">
          <Link href={`/admin/${name}`} className="inline-flex min-h-11 items-center underline decoration-line-strong underline-offset-[6px] transition-colors hover:text-accent">{copy.collections[name]}</Link>
        </h2>
        <p lang="en" className="text-sm text-fg-muted">{name}</p>
      </div>
      <dl className="grid grid-cols-2 content-start gap-x-6 gap-y-4 tabular-nums">
        {figures.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-fg-muted">{label}</dt>
            <dd className="mt-0.5">{value}</dd>
          </div>
        ))}
      </dl>
      {field && shares.length > 0 && (
        <div>
          <h3 className="text-sm text-fg-muted">{(copy.fields as Record<string, string>)[field]}</h3>
          <ul className="tabular-nums">
            {shares.map((b) => {
              const label = b.value === null ? copy.other : (copy.values as Record<string, string>)[b.value] ?? (b.value || copy.notSet);
              return (
                <li key={b.value ?? "rest"}>
                  <div className="flex min-h-11 items-center justify-between gap-4 text-[15px]">
                    {b.value ? <Link href={tableHref(name, { filters: { [field]: b.value } })} className="inline-flex min-h-11 min-w-0 items-center underline decoration-line-strong underline-offset-4 transition-colors [overflow-wrap:anywhere] hover:text-accent">{label}</Link> : label}
                    <span>{number(b.count)} <span className="text-fg-muted">({(b.count / count).toLocaleString(locale, { style: "percent" })})</span></span>
                  </div>
                  <div aria-hidden="true" className="h-1 bg-line"><div className="h-full bg-accent" style={{ width: `${(b.count / count) * 100}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </li>
  );
}
