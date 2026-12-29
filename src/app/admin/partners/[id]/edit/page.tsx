import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { PartnerForm } from "@/components/admin/partner-form";
import { catalogCopy } from "@/i18n/admin/catalog";
import { adminCopy } from "@/i18n/admin/common";
import { fmt } from "@/i18n/format";
import { getPartner } from "@/modules/admin/catalog";

type Props = PageProps<"/admin/partners/[id]/edit">;

export const metadata: Metadata = { title: "Edit: Partners · Admin", robots: { index: false } };

export default function Page({ params }: Props) {
  return <Suspense fallback={<AdminSkeleton />}><Edit params={params} /></Suspense>;
}

async function Edit({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const { locale, copy: { admin } } = await requireAdmin(`/admin/partners/${id}/edit`);
  const partner = await getPartner(id);
  if (!partner) notFound();
  const [copy, t] = [adminCopy[locale], catalogCopy[locale]];
  const { name, legalName, businessType, taxId, status, contactName, email, phone, notes, user } = partner;
  return (
    <AdminPage title={fmt(t.editPartner, { name })} parent={{ href: "/admin/partners", label: copy.nav.partners }}>
      <PartnerForm id={id} partner={{ name, legalName, businessType, taxId, status, contactName, email, phone, notes, userEmail: user?.email }} copy={copy} t={t} optional={admin.optional} cancelHref={`/admin/partners#partner-${id}`} />
    </AdminPage>
  );
}
