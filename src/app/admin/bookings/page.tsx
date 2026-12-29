import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingTable } from "@/components/admin/booking-table";
import { PeriodSelect, Toolbar } from "@/components/admin/controls";
import { LinkedFilters } from "@/components/admin/finance-filters";
import { AdminIcon } from "@/components/admin/icon";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { Empty, Pager, Tabs, withParams } from "@/components/admin/ui";
import { adminCopy } from "@/i18n/admin/common";
import { financeCopy } from "@/i18n/admin/finance";
import { listBookings } from "@/modules/admin/business";
import { bookingTab, parseBookingQuery } from "@/modules/admin/finance";
import type { Params } from "@/modules/admin/finance-query";
import { parsePeriod, periodParams } from "@/modules/admin/period";
import { BOOKING_GROUPS, BOOKING_STATUSES, PAYMENT_STATUSES, type BookingGroup } from "@/modules/admin/records";

const PATH = "/admin/bookings";
export const metadata: Metadata = { title: "Bookings · Admin", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/admin/bookings">) {
  return <Suspense fallback={<AdminSkeleton />}><Bookings searchParams={searchParams} /></Suspense>;
}

async function Bookings({ searchParams }: { searchParams: Promise<Params> }) {
  const { locale } = await requireAdmin(PATH);
  const search = await searchParams;
  const [copy, t] = [adminCopy[locale], financeCopy[locale]];
  const tab = bookingTab(search);
  const period = parsePeriod(search, new Date());
  const dated = search.period !== undefined; // without a period: every booking
  const query = { ...parseBookingQuery(search), range: dated ? period : undefined };
  const found = await listBookings(query);
  const filtered = dated || query.statuses || query.payment || query.hostId || query.spaceId || query.guestId || query.q;
  if (!found || (!found.total && !filtered)) return <AdminPage title={copy.nav.bookings}><Empty icon="bookings" title={found ? t.noBookings : copy.notConnected}><p>{t.noBookingsHint}</p></Empty></AdminPage>;
  const link = (change: Record<string, string | number | undefined>) => withParams(PATH, search, change);
  const sort = (key: "createdAt" | "start") => ({ href: link({ sort: key, dir: query.sort === key && query.dir === "desc" ? "asc" : "desc" }), dir: query.sort === key ? query.dir : undefined });
  return (
    <AdminPage title={copy.nav.bookings} actions={<>
      <PeriodSelect value={dated ? period.key : ""} first={period.first} last={period.last} copy={copy.period} all={t.allTime} />
      {found.total > 0 && <a href={withParams("/admin/export/bookings", search, dated ? { period: period.key, ...periodParams(period) } : {})} download className="adm-btn"><AdminIcon name="download" size={16} />{t.export}</a>}
    </>}>
      <Tabs label={copy.col.bookingStatus} items={[undefined, ...(Object.keys(BOOKING_GROUPS) as BookingGroup[])].map((key) => ({ href: link({ tab: key, status: undefined }), label: key ? t.bookingTabs[key] : copy.all, active: key === tab }))} />
      <Toolbar
        copy={copy}
        fields={[
          { name: "q", label: copy.search },
          { name: "status", label: copy.col.bookingStatus, options: (tab ? BOOKING_GROUPS[tab] : BOOKING_STATUSES).map((s) => ({ value: s, label: copy.booking[s] })) },
          { name: "payment", label: copy.col.payment, options: PAYMENT_STATUSES.map((s) => ({ value: s, label: copy.payment[s] })) },
        ]}
      >
        <LinkedFilters path={PATH} search={search} locale={locale} />
      </Toolbar>
      {found.total
        ? <BookingTable rows={found.rows} label={copy.nav.bookings} locale={locale} sorts={{ createdAt: sort("createdAt"), start: sort("start") }} />
        : <Empty icon="search" title={copy.noResults}><p>{copy.noResultsHint}</p></Empty>}
      {found.total > 0 && <Pager total={found.total} page={found.page} pages={found.pages} href={(page) => link({ page })} copy={copy} />}
    </AdminPage>
  );
}
