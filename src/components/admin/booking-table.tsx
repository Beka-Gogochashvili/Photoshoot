import { DataTable, RecordLink, Status, type Column } from "@/components/admin/ui";
import { formatDayMonth, formatTime, money } from "@/app/admin/format";
import { adminCopy } from "@/i18n/admin/common";
import { financeCopy } from "@/i18n/admin/finance";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import type { BookingView, SpaceRef } from "@/modules/admin/business";
import { dayOf } from "@/modules/admin/period";

/** "29 Dec", with the year when it isn't this one. */
export const shortDay = (iso: string, locale: Locale) => formatDayMonth(iso, locale, dayOf(new Date(iso)).slice(0, 4) !== dayOf(new Date()).slice(0, 4));
export const spaceName = ({ title }: SpaceRef, locale: Locale) => title?.[locale] || title?.en || title?.ka || "—";

/** Bookings as a table, wherever they are listed. `sorts`: sort links per column on the bookings page. `hide`: a column the place already answers. */
export function BookingTable({ rows, label, locale, sorts, hide }: { rows: BookingView[]; label: string; locale: Locale; sorts?: { createdAt: Column["sort"]; start: Column["sort"] }; hide?: "space" | "partner" | "customer" }) {
  const [{ col, booking, payment, hours }, t] = [adminCopy[locale], financeCopy[locale]];
  const columns: (Column & { cell: (b: BookingView) => React.ReactNode })[] = [
    { label: col.id, cell: (b) => <span className="whitespace-nowrap"><RecordLink kind="booking" id={b.id}>{b.reference}</RecordLink></span> },
    ...(hide === "customer" ? [] : [{ label: col.customer, cell: (b: BookingView) => <RecordLink kind="user" id={b.customer.id}>{b.customer.name}</RecordLink> }]),
    {
      label: hide === "space" ? col.partner : hide === "partner" ? col.space : t.spacePartner,
      cell: (b) => {
        const partner = <RecordLink kind="partner" id={b.partner.id}>{b.partner.name}</RecordLink>;
        if (hide === "space") return partner;
        return <><RecordLink kind="space" id={b.space.id}>{spaceName(b.space, locale)}</RecordLink>{hide !== "partner" && <span className="adm-sub">{partner}</span>}</>;
      },
    },
    { label: t.created, sort: sorts?.createdAt, cell: (b) => <span className="whitespace-nowrap">{shortDay(b.createdAt, locale)}</span> },
    { label: col.shootDate, sort: sorts?.start, cell: (b) => <><span className="whitespace-nowrap">{shortDay(b.start, locale)}</span><span className="adm-sub"><span className="whitespace-nowrap">{formatTime(b.start, locale)}–{formatTime(b.end, locale)}</span> · <span className="whitespace-nowrap">{fmt(hours, { count: b.hours })}</span></span></> },
    { label: col.total, num: true, cell: (b) => money(b.price.total) },
    { label: col.bookingStatus, cell: (b) => <Status value={b.status} labels={booking} /> },
    { label: col.payment, cell: (b) => <Status value={b.payment?.status} labels={payment} /> },
  ];
  return <DataTable label={label} columns={columns} rows={rows.map((b) => ({ id: b.id, cells: columns.map((c) => c.cell(b)) }))} />;
}
