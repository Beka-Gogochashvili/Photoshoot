import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminIcon } from "@/components/admin/icon";
import { AdminPage, AdminSkeleton, adminMetadata, requireAdmin } from "@/components/admin/page";
import { AdminRecord, RecordActions } from "@/components/admin/record";
import { rowName } from "@/app/admin/format";
import { moderationCopy } from "@/i18n/admin/moderation";
import { isCollection } from "@/modules/admin/collections";
import { getRow } from "@/modules/admin/repository";
import { spacesOf } from "@/modules/photos/review";

type Props = PageProps<"/admin/[collection]/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return adminMetadata((await params).collection, "View: ");
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <View {...props} />
    </Suspense>
  );
}

async function View({ params, searchParams }: Props) {
  const { collection: name, id } = await params;
  const i18n = await requireAdmin(`/admin/${name}/${id}`);
  const row = isCollection(name) ? await getRow(name, id) : null;
  if (!isCollection(name) || !row) notFound();
  const { locale, tx, copy: { admin: copy } } = i18n;
  const space = name === "shootPhotos" ? (await spacesOf([String(row.slug)])).get(String(row.slug)) : undefined;
  return (
    <AdminPage
      title={space ? tx(space.title) : rowName(row, locale)}
      parent={{ href: `/admin/${name}`, label: copy.collections[name] }}
      actions={<>
        {name === "shootPhotos" && <Link href={`/admin/moderation?photo=${id}`} className="adm-btn">{moderationCopy[locale].review}</Link>}
        <RecordActions name={name} row={row} i18n={i18n} leave />
      </>}
    >
      {(await searchParams).saved === "1" && <p role="status" className="adm-note" data-tone="ok"><AdminIcon name="check" />{copy.saved}</p>}
      <AdminRecord name={name} row={row} i18n={i18n} />
    </AdminPage>
  );
}
