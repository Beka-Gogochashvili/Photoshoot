import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminForm } from "@/components/admin/form";
import { AdminPage, AdminSkeleton, adminMetadata, requireAdmin } from "@/components/admin/page";
import { partnerChoices } from "@/modules/admin/catalog";
import { fieldsOf, isCollection } from "@/modules/admin/collections";

type Props = PageProps<"/admin/[collection]/new">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return adminMetadata((await params).collection, "New: ");
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Create {...props} />
    </Suspense>
  );
}

async function Create({ params, searchParams }: Props) {
  const { collection: name } = await params;
  const i18n = await requireAdmin(`/admin/${name}/new`);
  if (!isCollection(name) || !fieldsOf(name).some((f) => f.create)) notFound();
  const copy = i18n.copy.admin;
  const { partner } = await searchParams;
  return (
    <AdminPage title={copy.newTitle[name as keyof typeof copy.newTitle]} parent={{ href: `/admin/${name}`, label: copy.collections[name] }}>
      <AdminForm name={name} copy={copy} locale={i18n.locale} cancelHref={`/admin/${name}`} partners={name === "spaces" ? await partnerChoices(i18n.locale) : undefined} partner={typeof partner === "string" ? partner : undefined} />
    </AdminPage>
  );
}
