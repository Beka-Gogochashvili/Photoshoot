import type { BookingQuery, BookingView } from "./business";
import { dateOf, owed, type Entry, type Range } from "./ledger";
import { bucketsOf, parsePeriod, type Period } from "./period";
import { BOOKING_GROUPS, BOOKING_STATUSES, type BookingGroup, PAYMENT_STATUSES, PAYOUT_STATUSES, type PaymentStatus, type PayoutStatus } from "./records";

/** Reads the addresses of the finances and bookings pages. Pure. A value that isn't known is ignored; an id that isn't one finds nothing. */
export type Params = Record<string, string | string[] | undefined>;
const text = (params: Params, key: string) => [params[key]].flat()[0]?.trim().slice(0, 200) || undefined;
const oneOf = <T extends string>(options: readonly T[], value: string | undefined) => options.find((o) => o === value);
const pageOf = (params: Params) => (/^[1-9]\d{0,6}$/.test(text(params, "page") ?? "") ? Number(text(params, "page")) : 1);
const dirOf = (params: Params) => (text(params, "dir") === "asc" ? "asc" : "desc");

export interface TransactionQuery {
  period: Period;
  /** What the table covers: the period, or its bar `bar`. null: any time, because what hosts are owed is a balance and not a period's figure. */
  range: Range | null;
  bar?: number;
  status?: PaymentStatus;
  payout?: PayoutStatus | "open"; // "open": all that is still owed, due and failed
  partner?: string;
  space?: string;
  q?: string;
  sort: "date" | "amount";
  dir: "asc" | "desc";
  page: number;
}

export function parseTransactionQuery(params: Params, now: Date): TransactionQuery {
  const period = parsePeriod(params, now);
  const payout = oneOf([...PAYOUT_STATUSES, "open"] as const, text(params, "payout"));
  const balance = payout !== undefined && payout !== "transferred";
  const parts = bucketsOf(period);
  const n = text(params, "bar") ?? "";
  const bar = !balance && /^\d{1,2}$/.test(n) && Number(n) < parts.length ? Number(n) : undefined;
  return {
    period,
    range: balance ? null : bar === undefined ? { from: period.from, to: period.to } : parts[bar],
    bar,
    status: oneOf(PAYMENT_STATUSES, text(params, "status")),
    payout,
    partner: text(params, "partner")?.toLowerCase(),
    space: text(params, "space")?.toLowerCase(),
    q: text(params, "q"),
    sort: text(params, "sort") === "amount" ? "amount" : "date",
    dir: dirOf(params),
    page: pageOf(params),
  };
}

/** The payments that pass every filter except the dates: `totals` looks at those itself, because a refund counts on its own day. */
export function matching(entries: readonly Entry[], { status, payout, partner, space, q }: TransactionQuery, bookings: ReadonlyMap<string, BookingView>) {
  const wanted = q?.toLowerCase();
  return entries.filter((e) => {
    if (status && e.status !== status) return false;
    if (payout && (payout === "transferred" ? e.payout !== payout : !owed(e) || (payout !== "open" && e.payout !== payout))) return false;
    if (!partner && !space && !wanted) return true;
    const b = bookings.get(e.bookingId);
    if ((partner && b?.partner.id !== partner) || (space && b?.space.id !== space)) return false;
    return !wanted || [e.id, b?.reference, b?.customer.name, b?.customer.email, b?.partner.name, b?.space.title?.en, b?.space.title?.ka].some((t) => t?.toLowerCase().includes(wanted));
  });
}

/** Sorted copy. A sum that couldn't be read goes last either way. */
export function sorted(entries: readonly Entry[], { sort, dir }: Pick<TransactionQuery, "sort" | "dir">) {
  const sign = dir === "asc" ? 1 : -1;
  return entries.toSorted((a, b) => {
    if (sort === "amount" && a.amount !== b.amount) return a.amount === null ? 1 : b.amount === null ? -1 : sign * (a.amount - b.amount);
    return sign * (Date.parse(dateOf(a)) - Date.parse(dateOf(b))) || sign * a.id.localeCompare(b.id);
  });
}

export const bookingTab = (params: Params) => oneOf(Object.keys(BOOKING_GROUPS) as BookingGroup[], text(params, "tab"));

/** A status narrows its tab; one from another tab is ignored. */
export function parseBookingQuery(params: Params): BookingQuery {
  const tab = bookingTab(params);
  const status = oneOf(tab ? BOOKING_GROUPS[tab] : BOOKING_STATUSES, text(params, "status"));
  return {
    statuses: status ? [status] : tab && BOOKING_GROUPS[tab],
    payment: oneOf(PAYMENT_STATUSES, text(params, "payment")),
    hostId: text(params, "partner"),
    spaceId: text(params, "space"),
    guestId: text(params, "customer"),
    q: text(params, "q"),
    sort: text(params, "sort") === "start" ? "start" : "createdAt",
    dir: dirOf(params),
    page: pageOf(params),
  };
}
