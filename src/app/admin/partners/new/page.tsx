import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { PartnerForm } from "@/components/admin/partner-form";
import { catalogCopy } from "@/i18n/admin/catalog";
import { adminCopy } from "@/i18n/admin/common";

export const metadata: Metadata = { title: "New: Partners · Admin", robots: { index: false } };

export default function Page() {
  return <Suspense fallback={<AdminSkeleton />}><Create /></Suspense>;
}

async function Create() {
  const { locale, copy: { admin } } = await requireAdmin("/admin/partners/new");
  const [copy, t] = [adminCopy[locale], catalogCopy[locale]];
  return (
    <AdminPage title={t.newPartner} parent={{ href: "/admin/partners", label: copy.nav.partners }}>
      <PartnerForm copy={copy} t={t} optional={admin.optional} cancelHref="/admin/partners" />
    </AdminPage>
  );
}
