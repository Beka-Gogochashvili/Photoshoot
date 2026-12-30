import "server-only";
import type { RecordKind } from "@/components/admin/record-link";
import { adminCopy } from "@/i18n/admin/common";
import { reportsCopy } from "@/i18n/admin/reports";
import type { Locale, LocalizedText } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { isConnected, onlyAdmin } from "./access";
import { bookings, bookingsOf, hostProfiles, listBookings, openPayouts, PAGE_SIZE, payments, paymentsIn, storedSpaces, type BookingView } from "./business";
import { listTransactions, parseBookingQuery } from "./finance";
import { dateOf, inside, outstanding, owed, toEntry, totals, type Entry, type Range } from "./ledger";
import { parsePeriod } from "./period";
import { toId } from "./query";
import { BOOKING_GROUPS, type BookingStatus } from "./records";

/** The reports: the page and the CSV file both show what `readReport` returns, so they can't disagree. */
export const REPORTS = ["spaces", "partners", "bookings", "transactions", "commission", "refunds", "payouts"] as const;
export type ReportName = (typeof REPORTS)[number];
export const isReport = (name: string): name is ReportName => (REPORTS as readonly string[]).includes(name);

/** The most rows one CSV file holds. A longer one says so in its last line. */
export const FILE_ROWS = 10_000;

export interface ReportColumn {
  label: string;
  kind?: "money" | "count" | "date"; // money: whole tetri; date: ISO
  link?: RecordKind; // the cells are records
  words?: Record<string, string>; // the cells are statuses
  file?: true; // only in the CSV file: the table on screen has no room for it
}
export type ReportCell = string | number | null | { id: string; text: string };
export interface Report {
  figures: { label: string; value: number | null; money?: boolean; note?: string }[];
  columns: ReportColumn[];
  rows: ReportCell[][];
  foot: ReportCell[][]; // total lines, over every row and not only the ones here
  notes: string[];
  range: Range | null; // what the rows cover; null: all time
  total: number;
  page: number;
  pages: number;
}
type Params = Record<string, string | string[] | undefined>;
type Body = Omit<Report, "page" | "pages" | "total" | "rows" | "range"> & { count: number; rows: (from: number, to: number) => ReportCell[][] | Promise<ReportCell[][]> };

/** One page of a report, or with `all` as much as a file holds. null: what it is about isn't connected yet. */
export async function readReport(name: ReportName, params: Params, locale: Locale, { all = false }: { all?: boolean } = {}): Promise<Report | null> {
  await onlyAdmin();
  const now = new Date();
  const period = parsePeriod(params, now);
  const copy = adminCopy[locale];
  const texts = reportsCopy[locale];
  const { col } = copy;
  const place = (title: LocalizedText | null | undefined) => title?.[locale] || title?.en || "—";
  const link = (id: string | undefined, text: string | null | undefined): ReportCell => (id && text ? { id, text } : "—");
  const about = (b: BookingView | null | undefined) => ({
    booking: link(b?.id, b?.reference), customer: link(b?.customer.id, b?.customer.name), space: link(b?.space.id, b && place(b.space.title)), partner: link(b?.partner.id, b?.partner.name),
  });
  const COL = {
    booking: { label: texts.booking, link: "booking" }, customer: { label: col.customer, link: "user" }, space: { label: col.space, link: "space" }, partner: { label: col.partner, link: "partner" },
    commission: { label: col.commission, kind: "money" }, hostShare: { label: col.hostShare, kind: "money" }, payment: { label: col.payment, words: copy.payment },
  } as const satisfies Record<string, ReportColumn>;
  const notes = (unknown: number, unreadable: number) => [...(unknown ? [fmt(texts.leftOut, { count: unknown })] : []), ...(unreadable ? [fmt(texts.unreadable, { count: unreadable })] : [])];

  const paged = async ({ count, rows, ...rest }: Body): Promise<Report> => {
    const size = all ? FILE_ROWS : PAGE_SIZE;
    const pages = Math.max(1, Math.ceil(count / size));
    const page = all ? 1 : Math.min(/^[1-9]\d{0,6}$/.test(String(params.page)) ? Number(params.page) : 1, pages);
    return { ...rest, range: period, total: count, page, pages, rows: await rows((page - 1) * size, page * size) };
  };

  switch (name) {
    case "spaces":
    case "partners": {
      const side = name === "spaces" ? "space" : "partner";
      const [entries, open, made] = await Promise.all([paymentsIn(period), openPayouts(), bookingsMade(side === "space" ? "spaceId" : "hostId", period)]);
      if (!entries || !open || !made) return null;
      const known = await bookingsOf([...entries, ...open]);
      const owner = (e: Entry) => known.get(e.bookingId)?.[side].id ?? "";
      const [received, due] = [Map.groupBy(entries, owner), Map.groupBy(open, owner)];
      const names = await ownerNames(side, [...new Set([...made.keys(), ...received.keys(), ...due.keys()])], known.values(), place);
      const line = (t: ReturnType<typeof totals>, owedNow: number) => (side === "space" ? [t.collected, t.commission, owedNow] : [t.collected, t.commission, t.hostShare, owedNow]);
      const list = [...names].map(([id, text]) => ({ id, text, count: made.get(id) ?? 0, sums: totals(received.get(id) ?? [], period), due: outstanding(due.get(id) ?? [], now).due }))
        .sort((a, b) => b.sums.collected - a.sums.collected || b.count - a.count || a.text.localeCompare(b.text, locale));
      const sum = totals(entries, period);
      const balance = outstanding(open, now);
      const count = [...made.values()].reduce((a, b) => a + b, 0);
      return paged({
        figures: [{ label: copy.nav.bookings, value: count }, { label: copy.money.collected, value: sum.collected, money: true }, { label: copy.money.commission, value: sum.commission, money: true }, { label: copy.money.outstanding, value: balance.due, money: true }],
        columns: [COL[side], { label: col.bookings, kind: "count" }, { label: copy.money.collected, kind: "money" }, { label: copy.money.commission, kind: "money" }, ...(side === "space" ? [] : [{ label: copy.money.hostShare, kind: "money" } as const]), { label: col.due, kind: "money" }],
        count: list.length,
        rows: (from, to) => list.slice(from, to).map((r) => [link(r.id, r.text), r.count, ...line(r.sums, r.due)]),
        foot: [[texts.total, count, ...line(sum, balance.due)]],
        notes: notes(sum.unknownShares + balance.unknown, sum.unreadable),
      });
    }

    case "bookings": {
      // Without a period in the address the file covers all time, like the bookings page it can be opened from.
      const range = params.period === undefined ? undefined : period;
      const query = { ...parseBookingQuery(params), range };
      const [found, statuses] = await Promise.all([listBookings({ ...query, ...(all && { page: 1, limit: FILE_ROWS }) }), range ? bookingsMade("status", range) : null]);
      if (!found) return null;
      const count = (...list: BookingStatus[]) => list.reduce((sum, s) => sum + (statuses?.get(s) ?? 0), 0);
      return {
        figures: [{ label: texts.made, value: found.total }, { label: texts.held, value: count(...BOOKING_GROUPS.held) }, { label: texts.waiting, value: count(...BOOKING_GROUPS.waiting) }, { label: texts.off, value: count(...BOOKING_GROUPS.off) }],
        columns: [COL.booking, { label: col.created, kind: "date" }, { ...COL.customer, file: true }, COL.space, { ...COL.partner, file: true }, { label: col.shootDate, kind: "date" }, { label: texts.hours, kind: "count", file: true }, { label: texts.price, kind: "money" }, { label: col.bookingStatus, words: copy.booking }, { ...COL.payment, file: true }],
        rows: found.rows.map((b) => { const a = about(b); return [a.booking, b.createdAt, a.customer, a.space, a.partner, b.start, b.hours, b.price.total, b.status, b.payment?.status ?? null]; }),
        foot: [],
        notes: [],
        range: range ?? null,
        total: found.total,
        page: found.page,
        pages: found.pages,
      };
    }

    case "transactions": {
      const found = await listTransactions(params, { all });
      if (!found) return null;
      const { totals: sum, rows, range, total, page, pages } = found;
      return {
        figures: [{ label: copy.money.collected, value: sum.collected, money: true }, { label: copy.money.refunds, value: sum.refunded, money: true }, { label: copy.money.commission, value: sum.commission, money: true }, { label: copy.money.hostShare, value: sum.hostShare, money: true }],
        columns: [COL.booking, { label: col.date, kind: "date" }, { ...COL.customer, file: true }, COL.space, { ...COL.partner, file: true }, { label: col.amount, kind: "money", file: true }, { label: texts.paid, kind: "money" }, COL.commission, COL.hostShare, COL.payment, { label: col.payout, words: copy.payout, file: true }],
        rows: rows.slice(0, all ? FILE_ROWS : undefined).map(({ entry: e, booking }) => { const a = about(booking); return [a.booking, dateOf(e), a.customer, a.space, a.partner, e.amount, e.paidAt ? e.amount : null, e.commission, e.hostShare, e.status, e.payout]; }),
        foot: [[texts.total, null, null, null, null, null, sum.collected, sum.commission, sum.hostShare, null, null]],
        notes: notes(sum.unknownShares, sum.unreadable),
        range, total, page, pages,
      };
    }

    case "commission": {
      const received = (await paymentsIn(period))?.filter((e) => inside(e.paidAt, period)).sort(newestFirst(dateOf));
      if (!received) return null;
      const sum = totals(received); // the whole of these payments, with refunds made after the period: the commission is what is left after them
      return paged({
        figures: [{ label: copy.money.commission, value: sum.commission, money: true }, { label: copy.money.collected, value: sum.collected, money: true }, { label: texts.payments, value: received.length }, { label: texts.noShare, value: received.filter((e) => e.commission === null).length }],
        columns: [COL.booking, { label: texts.paidAt, kind: "date" }, COL.space, COL.partner, { label: texts.paid, kind: "money" }, { label: texts.given, kind: "money" }, COL.commission],
        count: received.length,
        rows: async (from, to) => {
          const shown = received.slice(from, to);
          const known = await bookingsOf(shown);
          return shown.map((e) => { const a = about(known.get(e.bookingId)); return [a.booking, e.paidAt, a.space, a.partner, e.amount, e.amount === null ? null : e.refunded, e.commission]; });
        },
        foot: [[texts.total, null, null, null, sum.collected, sum.refunded, sum.commission]],
        notes: notes(sum.unknownShares, sum.unreadable),
      });
    }

    case "refunds": {
      const entries = await paymentsIn(period);
      if (!entries) return null;
      const refunds = entries.flatMap((e) => (e.amount === null ? [] : e.refunds.filter((r) => inside(r.at, period)).map((r) => ({ ...r, entry: e })))).sort(newestFirst((r) => r.at));
      const sum = totals(entries, period);
      return paged({
        figures: [{ label: copy.money.refunds, value: sum.refunded, money: true }, { label: texts.refundCount, value: refunds.length }, { label: texts.refundedBookings, value: new Set(refunds.map((r) => r.entry.bookingId)).size }],
        columns: [COL.booking, { label: texts.refundDate, kind: "date" }, { ...COL.customer, file: true }, COL.space, COL.partner, { label: texts.paid, kind: "money" }, { label: texts.refund, kind: "money" }, COL.payment],
        count: refunds.length,
        rows: async (from, to) => {
          const shown = refunds.slice(from, to);
          const known = await bookingsOf(shown.map((r) => r.entry));
          return shown.map(({ at, amount, entry: e }) => { const a = about(known.get(e.bookingId)); return [a.booking, at, a.customer, a.space, a.partner, e.amount, amount, e.status]; });
        },
        foot: [[texts.total, null, null, null, null, null, sum.refunded, null]],
        notes: notes(0, sum.unreadable),
      });
    }

    case "payouts": {
      const [open, sent] = await Promise.all([openPayouts(), transferredIn(period)]);
      if (!open || !sent) return null;
      const due = open.filter(owed).sort((a, b) => (a.payoutDueAt ?? "9").localeCompare(b.payoutDueAt ?? "9"));
      const [balance, paid] = [outstanding(open, now), totals(sent)];
      const list = [...due, ...sent.sort(newestFirst((e) => e.transferredAt ?? ""))];
      return paged({
        figures: [{ label: texts.dueNow, value: balance.due, money: true, note: fmt(copy.records, { count: balance.count }) }, { label: texts.overdue, value: balance.overdue, money: true, note: fmt(copy.records, { count: balance.overdueCount }) }, { label: texts.transferred, value: paid.hostShare, money: true, note: fmt(copy.records, { count: sent.length }) }],
        columns: [COL.booking, COL.partner, { ...COL.space, file: true }, COL.hostShare, { label: texts.overdue, kind: "money" }, { label: col.payout, words: copy.payout }, { label: texts.dueDate, kind: "date" }, { label: texts.transferDate, kind: "date" }],
        count: list.length,
        rows: async (from, to) => {
          const shown = list.slice(from, to);
          const known = await bookingsOf(shown);
          return shown.map((e) => { const a = about(known.get(e.bookingId)); return [a.booking, a.partner, a.space, e.hostShare, outstanding([e], now).overdue || null, e.payout, e.payoutDueAt, e.transferredAt]; });
        },
        foot: [[texts.dueNow, null, null, balance.due, balance.overdue, null, null, null], [copy.payout.transferred, null, null, paid.hostShare, null, null, null, null]],
        notes: notes(balance.unknown + paid.unknownShares, open.filter((e) => e.amount === null).length + paid.unreadable),
      });
    }
  }
}

const newestFirst = <T>(at: (item: T) => string) => (a: T, b: T) => at(b).localeCompare(at(a));

/** How many bookings were made in the period, by one of their fields. null: bookings aren't connected yet. */
async function bookingsMade(by: "spaceId" | "hostId" | "status", { from, to }: Range): Promise<Map<string, number> | null> {
  if (!(await isConnected("bookings"))) return null;
  const groups = await bookings().aggregate([{ $match: { createdAt: { $gte: from, $lt: to } } }, { $group: { _id: `$${by}`, count: { $sum: 1 } } }]).toArray();
  return new Map(groups.map((g) => [g._id ? String(g._id) : "", g.count]));
}

/** Payouts that reached the host in the period, whenever the payment itself was. null: payments aren't connected yet. */
async function transferredIn({ from, to }: Range): Promise<Entry[] | null> {
  if (!(await isConnected("payments"))) return null;
  return (await payments().find({ "payout.status": "transferred", "payout.transferredAt": { $gte: from, $lt: to } }, { projection: { providerRef: 0 } }).toArray()).map(toEntry);
}

/** What each space or partner is called now; one that is gone keeps the name on its bookings. */
async function ownerNames(side: "space" | "partner", ids: string[], seen: Iterable<BookingView>, place: (title: LocalizedText | null | undefined) => string): Promise<Map<string, string>> {
  const _id = { $in: ids.flatMap((id) => toId(id) ?? []) };
  const now = side === "space"
    ? (await storedSpaces().find({ _id }, { projection: { title: 1 } }).toArray()).map((s) => [String(s._id), place(s.title)] as const)
    : (await hostProfiles().find({ _id }, { projection: { name: 1 } }).toArray()).map((h) => [String(h._id), h.name] as const);
  const before = [...seen].map((b) => (side === "space" ? [b.space.id, place(b.space.title)] as const : [b.partner.id, b.partner.name] as const));
  const names = new Map([...before, ...now]);
  return new Map(ids.map((id) => [id, names.get(id) ?? "—"]));
}

/** Whether the address names a real period: a mistyped one must not quietly become another period's file. */
export const isPeriod = (params: Params) => params.period === undefined || params.period === parsePeriod(params, new Date()).key;
