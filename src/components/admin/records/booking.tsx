import Link from "next/link";
import { spaceName } from "@/components/admin/booking-table";
import { Details, RecordLink, Status } from "@/components/admin/ui";
import { formatDate, formatDayMonth, formatTime, isPast, money } from "@/app/admin/format";
import { adminCopy } from "@/i18n/admin/common";
import { financeCopy } from "@/i18n/admin/finance";
import { fmt } from "@/i18n/format";
import { getI18n } from "@/lib/locale";
import { isConnected } from "@/modules/admin/access";
import { getBooking } from "@/modules/admin/business";
import { disputesOf } from "@/modules/admin/finance";
import { dateOf, owed, totals, type Entry } from "@/modules/admin/ledger";
import type { OpenedRecord } from "@/modules/admin/open-record";

/** What the dialog shows for one booking. null: it doesn't exist. It only shows: nothing here can move money. */
export async function BookingRecord(id: string): Promise<OpenedRecord | null> {
  const [{ locale }, b, found, connected] = await Promise.all([getI18n(), getBooking(id), disputesOf(id), isConnected("payments")]);
  if (!b) return null;
  const [copy, t] = [adminCopy[locale], financeCopy[locale]];
  const sum = totals(b.payments);
  const day = (at: string) => formatDayMonth(at, locale, true);
  const known = (n: number | null) => (n === null ? <span className="adm-muted">{copy.unknown}</span> : money(n));
  // Of money that was received. Before that there is nothing to share, and a share nobody recorded stays unknown.
  const share = (n: number) => (!sum.payments ? "—" : sum.unknownShares ? known(null) : money(n));
  const after = (label: string) => (sum.refunded ? `${label} · ${t.afterRefunds}` : label);
  const payout = (e: Entry) => [
    { label: copy.col.payout, value: <Status value={e.payout} labels={copy.payout} /> },
    ...(e.payoutDueAt ? [{ label: t.payoutDue, value: owed(e) && isPast(e.payoutDueAt) ? <span data-tone="bad" className="text-(--tone)">{fmt(t.overdueSince, { date: day(e.payoutDueAt) })}</span> : day(e.payoutDueAt) }] : []),
    ...(e.transferredAt ? [{ label: t.transferredAt, value: day(e.transferredAt) }] : []),
  ];
  return {
    title: b.reference,
    body: (
      <>
        <Details items={[
          { label: copy.col.bookingStatus, value: <Status value={b.status} labels={copy.booking} /> },
          { label: copy.col.payment, value: <Status value={b.payment?.status} labels={copy.payment} /> },
          ...(b.payment ? payout(b.payment) : []),
        ]} />
        <h3 className="adm-h3">{t.shoot}</h3>
        <Details items={[
          { label: copy.col.space, value: <RecordLink kind="space" id={b.space.id}>{spaceName(b.space, locale)}</RecordLink> },
          { label: copy.col.partner, value: <RecordLink kind="partner" id={b.partner.id}>{b.partner.name}</RecordLink> },
          { label: copy.col.customer, value: <RecordLink kind="user" id={b.customer.id}>{b.customer.name}</RecordLink> },
          { label: copy.col.shootDate, value: day(b.start) },
          { label: t.shootTime, value: `${formatTime(b.start, locale)}–${formatTime(b.end, locale)} · ${fmt(copy.hours, { count: b.hours })}` },
          { label: copy.col.created, value: formatDate(b.createdAt, locale) },
        ]} />
        <h3 className="adm-h3">{t.receipt}</h3>
        <Details items={[
          { label: t.price, value: known(b.price.subtotal) },
          { label: t.discount, value: b.price.discount ? `−${money(b.price.discount)}` : known(b.price.discount) },
          { label: copy.col.total, value: known(b.price.total) },
          { label: t.paid, value: !connected ? copy.notConnected : sum.unreadable ? known(null) : money(sum.collected) },
          ...(sum.refunded ? [{ label: copy.money.refunds, value: `−${money(sum.refunded)}` }] : []),
          { label: after(copy.col.commission), value: share(sum.commission) },
          { label: after(copy.col.hostShare), value: share(sum.hostShare) },
        ]} />
        {b.payments.length > 1 && (
          <>
            <h3 className="adm-h3">{t.payments}</h3>
            {b.payments.toSorted((a, z) => dateOf(z).localeCompare(dateOf(a))).map((e) => (
              <Details key={e.id} items={[
                { label: formatDate(dateOf(e), locale), value: <span className="flex flex-wrap items-center gap-2">{known(e.amount)}<Status value={e.status} labels={copy.payment} /></span> },
                ...(e.refunded ? [{ label: copy.money.refunds, value: `−${money(e.refunded)}` }] : []),
                ...(e.payout ? payout(e) : []),
              ]} />
            ))}
          </>
        )}
        {found.length > 0 && (
          <>
            <div className="adm-heading mt-6 mb-0!"><h3 className="adm-h3">{t.dispute}</h3><Link href="/admin/disputes" className="adm-link">{t.allDisputes}</Link></div>
            {found.map((d) => (
              <div key={String(d._id)} className="mt-3 text-sm">
                <p>{d.reason}</p>
                <Details items={[{ label: day(d.createdAt.toISOString()), value: <Status value={d.status} labels={copy.dispute} /> }]} />
              </div>
            ))}
          </>
        )}
      </>
    ),
  };
}
