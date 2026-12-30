import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminForm } from "@/components/admin/form";
import { AdminPage, AdminSkeleton, adminMetadata, requireAdmin } from "@/components/admin/page";
import { readOnlyReason, rowName } from "@/app/admin/format";
import { fmt } from "@/i18n/format";
import { partnerChoices } from "@/modules/admin/catalog";
import { isCollection } from "@/modules/admin/collections";
import { getRow } from "@/modules/admin/repository";

type Props = PageProps<"/admin/[collection]/[id]/edit">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return adminMetadata((await params).collection, "Edit: ");
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Edit params={params} />
    </Suspense>
  );
}

async function Edit({ params }: Pick<Props, "params">) {
  const { collection: name, id } = await params;
  const i18n = await requireAdmin(`/admin/${name}/${id}/edit`);
  const row = isCollection(name) ? await getRow(name, id) : null;
  if (!isCollection(name) || !row) notFound();
  if (readOnlyReason(name, row)) redirect(`/admin/${name}/${id}`); // that page says why
  const copy = i18n.copy.admin;
  return (
    <AdminPage title={fmt(copy.editTitle, { name: rowName(row, i18n.locale) })} parent={{ href: `/admin/${name}`, label: copy.collections[name] }}>
      <AdminForm name={name} row={row} copy={copy} locale={i18n.locale} cancelHref={name === "spaces" ? `/admin/spaces#space-${id}` : `/admin/${name}/${id}`} partners={name === "spaces" ? await partnerChoices(i18n.locale) : undefined} />
    </AdminPage>
  );
}
