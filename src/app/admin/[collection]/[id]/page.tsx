import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminDelete } from "@/components/admin-delete";
import { AdminPage, adminMetadata, requireAdmin } from "@/components/admin-page";
import { AdminValue } from "@/components/admin-value";
import { linkClass, readOnlyReason, rowName } from "@/app/admin/format";
import { fmt } from "@/i18n/format";
import { fieldsOf, isCollection, type Field } from "@/modules/admin/collections";
import { getRow } from "@/modules/admin/repository";

type Props = PageProps<"/admin/[collection]/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return adminMetadata((await params).collection, "View: ");
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-bg" />}>
      <View {...props} />
    </Suspense>
  );
}

async function View({ params, searchParams }: Props) {
  const { collection: name, id } = await params;
  const i18n = await requireAdmin(`/admin/${name}/${id}`);
  const row = isCollection(name) ? await getRow(name, id) : null;
  if (!isCollection(name) || !row) notFound();
  const { locale, copy: { admin: copy } } = i18n;
  const about = rowName(row, locale);
  const readOnly = readOnlyReason(name, row);
  // A shoot photo's file has no value to show; the review page shows the picture.
  const fields: Field[] = [{ name: "id", kind: "text" }, ...fieldsOf(name).filter((f) => f.kind !== "image")];
  return (
    <AdminPage i18n={i18n} current={name} title={about}>
      {(await searchParams).saved === "1" && <p role="status" className="t-body mt-4 border-l-2 border-accent pl-3">{copy.saved}</p>}
      {readOnly && <p className="t-body mt-4 max-w-[62ch] text-fg-muted">{copy.readOnly[readOnly]}</p>}
      <div className="mt-5 flex flex-wrap items-start gap-x-6 gap-y-2">
        {!readOnly && <Link href={`/admin/${name}/${id}/edit`} className="btn">{copy.edit}</Link>}
        <AdminDelete name={name} id={id} leave label={copy.delete} about={about} pendingLabel={copy.working} confirmText={fmt(copy.deleteConfirm[name], { name: about })} errors={copy.errors} />
        {name === "shootPhotos" && <Link href="/admin/photos" className={linkClass}>{i18n.copy.photos.review}</Link>}
        <Link href={`/admin/${name}`} className={linkClass}>{copy.back}</Link>
      </div>
      <dl className="mt-8 max-w-[60rem] border-b border-line">
        {fields.map((f) => (
          <div key={f.name} className="grid gap-x-6 gap-y-1 border-t border-line py-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
            <dt className="text-sm text-fg-muted">{f.name === "id" ? copy.id : (copy.fields as Record<string, string>)[f.name]}</dt>
            <dd className="text-[15px] tabular-nums [overflow-wrap:anywhere]"><AdminValue field={f} value={row[f.name]} i18n={i18n} full /></dd>
          </div>
        ))}
      </dl>
    </AdminPage>
  );
}
