import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminForm } from "@/components/admin-form";
import { AdminPage, adminMetadata, requireAdmin } from "@/components/admin-page";
import { linkClass } from "@/app/admin/format";
import { fmt } from "@/i18n/format";
import { isCollection } from "@/modules/admin/collections";

type Props = PageProps<"/admin/[collection]/new">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return adminMetadata((await params).collection, "New: ");
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-bg" />}>
      <Create params={params} />
    </Suspense>
  );
}

async function Create({ params }: Pick<Props, "params">) {
  const { collection: name } = await params;
  const i18n = await requireAdmin(`/admin/${name}/new`);
  if (!isCollection(name)) notFound();
  const copy = i18n.copy.admin;
  return (
    <AdminPage i18n={i18n} current={name} title={fmt(copy.newTitle, { name: copy.collections[name] })}>
      <Link href={`/admin/${name}`} className={`mt-2 ${linkClass}`}>{copy.cancel}</Link>
      <AdminForm name={name} copy={copy} />
    </AdminPage>
  );
}
