import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminDelete } from "@/components/admin-delete";
import { AdminFilters } from "@/components/admin-filters";
import { AdminPage, adminMetadata, requireAdmin } from "@/components/admin-page";
import { AdminValue } from "@/components/admin-value";
import { linkClass, readOnlyReason, rowName, tableHref } from "@/app/admin/format";
import { fmt } from "@/i18n/format";
import { fieldsOf, isCollection, type Field } from "@/modules/admin/collections";
import { parseListQuery } from "@/modules/admin/query";
import { listRows } from "@/modules/admin/repository";
import { DEMO_LISTINGS } from "@/modules/demo/mode";

type Props = PageProps<"/admin/[collection]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return adminMetadata((await params).collection);
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-bg" />}>
      <Table {...props} />
    </Suspense>
  );
}

async function Table({ params, searchParams }: Props) {
  const { collection: name } = await params;
  const i18n = await requireAdmin(`/admin/${name}`);
  if (!isCollection(name)) notFound();
  const query = parseListQuery(name, await searchParams);
  const { rows, total, page, pages } = await listRows(name, query);
  const { locale, copy: { admin: copy } } = i18n;
  const title = copy.collections[name];
  const columns: Field[] = [{ name: "id", kind: "text" }, ...fieldsOf(name).filter((f) => f.list)];
  const filtered = Object.keys(query.filters).length > 0;
  const { sort, dir } = query;

  return (
    <AdminPage i18n={i18n} current={name} exact title={title}>
      {name === "spaces" && DEMO_LISTINGS && <p className="t-body mt-4 max-w-[62ch] border-l-2 border-accent pl-3">{copy.demoNote}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href={`/admin/${name}/new`} className="btn">{copy.create}</Link>
        {name === "shootPhotos" && <Link href="/admin/photos" className={linkClass}>{i18n.copy.photos.review}</Link>}
      </div>
      <AdminFilters name={name} query={query} copy={copy} />
      <p id="admin-count" tabIndex={-1} className="mt-5 text-[15px] text-fg-muted tabular-nums outline-none">{fmt(filtered ? copy.found : copy.total, { count: total.toLocaleString(locale) })}</p>
      {rows.length === 0 ? (
        <p className="t-body mt-3">{filtered ? copy.noMatch : copy.empty}</p>
      ) : (
        <div role="region" aria-label={title} tabIndex={0} className="mt-3 overflow-x-auto focus-visible:outline-offset-[-2px]">
          <table className="w-full border-collapse text-left text-[15px] whitespace-nowrap tabular-nums">
            <thead>
              <tr className="border-b border-line-strong text-sm text-fg-muted">
                {columns.map((f) => {
                  const label = f.name === "id" ? copy.id : (copy.fields as Record<string, string>)[f.name];
                  const sorted = sort === f.name;
                  return (
                    <th key={f.name} scope="col" aria-sort={sorted ? (dir === "asc" ? "ascending" : "descending") : undefined} className="pr-6 font-medium">
                      {f.kind === "json" ? label : (
                        <Link href={tableHref(name, { filters: query.filters, sort: f.name, dir: sorted && dir === "asc" ? "desc" : "asc" })} className={`inline-flex min-h-11 items-center gap-1 transition-colors hover:text-accent ${sorted ? "text-fg" : ""}`}>
                          {label}
                          <span aria-hidden="true">{sorted ? (dir === "asc" ? "↑" : "↓") : "↕"}</span>
                        </Link>
                      )}
                    </th>
                  );
                })}
                <th scope="col" className="font-medium">{copy.actions}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const about = rowName(row, locale);
                return (
                  <tr key={row.id} className="border-b border-line">
                    {columns.map((f) => (
                      <td key={f.name} className="pr-6">
                        {f.name === "id" ? <span title={row.id} className="text-fg-muted">…{row.id.slice(-6)}</span> : <AdminValue field={f} value={row[f.name]} i18n={i18n} />}
                      </td>
                    ))}
                    <td>
                      <div className="flex gap-x-5">
                        <Link href={`/admin/${name}/${row.id}`} aria-label={`${copy.view}: ${about}`} className={linkClass}>{copy.view}</Link>
                        {!readOnlyReason(name, row) && <Link href={`/admin/${name}/${row.id}/edit`} aria-label={`${copy.edit}: ${about}`} className={linkClass}>{copy.edit}</Link>}
                        <AdminDelete name={name} id={row.id} label={copy.delete} about={about} pendingLabel={copy.working} confirmText={fmt(copy.deleteConfirm[name], { name: about })} errors={copy.errors} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label={copy.pages} className="mt-5 flex flex-wrap items-center gap-x-6 text-[15px] tabular-nums">
          {page > 1 && <Link href={tableHref(name, { ...query, page: page - 1 })} className={linkClass}>{copy.prev}</Link>}
          <span>{fmt(copy.pageOf, { page, pages })}</span>
          {page < pages && <Link href={tableHref(name, { ...query, page: page + 1 })} className={linkClass}>{copy.next}</Link>}
        </nav>
      )}
    </AdminPage>
  );
}
