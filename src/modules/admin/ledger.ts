import type { Payment, PaymentStatus, PayoutStatus } from "./records";

/**
 * The one place where money is added up: the overview, finances, bookings, partners, spaces, reports and CSV files all use `totals`.
 * Pure, so the tests can run it. Amounts are whole tetri. null means "not known", which is not the same as 0.
 */
export interface Entry {
  id: string;
  bookingId: string;
  status: PaymentStatus;
  createdAt: string; // ISO
  paidAt: string | null; // set once money was received, also when it was refunded later
  amount: number | null; // null: not a whole number of tetri in GEL, so left out of every sum
  refunded: number;
  refunds: { amount: number; at: string }[];
  commission: number | null; // FrameSpot's and the host's share, after refunds
  hostShare: number | null;
  payout: PayoutStatus | null;
  payoutDueAt: string | null;
  transferredAt: string | null;
}

export const CAPTURED: readonly PaymentStatus[] = ["paid", "partially_refunded", "refunded"];
const whole = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
const iso = (d: Date | undefined) => (d instanceof Date && !Number.isNaN(d.getTime()) ? d.toISOString() : null);

export function toEntry(p: Omit<Payment, "_id" | "bookingId"> & { _id: unknown; bookingId: unknown }): Entry {
  const captured = CAPTURED.includes(p.status);
  const refunds = (p.refunds ?? []).flatMap((r) => (whole(r.amount) ? [{ amount: r.amount, at: iso(r.at) ?? iso(p.createdAt)! }] : []));
  const readable = whole(p.amount) && p.currency === "GEL" && refunds.length === (p.refunds?.length ?? 0);
  const amount = readable ? p.amount : null;
  const listed = refunds.reduce((sum, r) => sum + r.amount, 0);
  // "refunded" without a list of refunds still means all of it went back.
  const refunded = amount === null ? 0 : p.status === "refunded" && !refunds.length ? amount : listed;
  if (amount !== null && p.status === "refunded" && !refunds.length) refunds.push({ amount, at: iso(p.paidAt) ?? iso(p.createdAt)! });
  const share = (side: "platform" | "host") => {
    if (!captured || amount === null) return null;
    if (refunded === amount) return 0; // nothing is left to share
    if (!whole(p.split?.[side])) return null;
    let left = p.split[side];
    for (const r of p.refunds ?? []) {
      if (!whole(r.split?.[side])) return null; // who gives back how much is the provider's record, not our guess
      left -= r.split[side];
    }
    return left >= 0 ? left : null;
  };
  return {
    id: String(p._id),
    bookingId: String(p.bookingId),
    status: p.status,
    createdAt: iso(p.createdAt)!,
    paidAt: captured ? iso(p.paidAt) ?? iso(p.createdAt) : null,
    amount,
    refunded,
    refunds,
    commission: share("platform"),
    hostShare: share("host"),
    payout: captured ? p.payout?.status ?? null : null,
    payoutDueAt: iso(p.payout?.dueAt),
    transferredAt: iso(p.payout?.transferredAt),
  };
}

export interface Range { from: Date; to: Date } // `to` is not included
export const inside = (at: string | null, range?: Range) => at !== null && (!range || (Date.parse(at) >= range.from.getTime() && Date.parse(at) < range.to.getTime()));

/** The moment that puts a payment in a period: when it was received, or made if it never was. */
export const dateOf = (e: Entry) => e.paidAt ?? e.createdAt;
/** The host still has to get money for it. A failed transfer is still owed; after a full refund nothing is. */
export const owed = (e: Entry) => (e.payout === "due" || e.payout === "failed") && e.hostShare !== 0;

export interface Totals {
  /** Money received in the period, before refunds. */
  collected: number;
  payments: number;
  /** Money given back in the period, also for payments received earlier. */
  refunded: number;
  /** FrameSpot's and the hosts' shares of the payments received in the period, after their refunds. */
  commission: number;
  hostShare: number;
  /** Received payments whose shares are not recorded: `commission` and `hostShare` leave them out. */
  unknownShares: number;
  /** Amounts that couldn't be read: left out of everything. */
  unreadable: number;
  /** By current status: payments received in the period, and unpaid or failed ones made in it. */
  byStatus: Record<PaymentStatus, number>;
}

/** The figures of a period (or of all time). `collected` minus `refunded` is what stayed in. */
export function totals(entries: readonly Entry[], range?: Range): Totals {
  const sum: Totals = { collected: 0, payments: 0, refunded: 0, commission: 0, hostShare: 0, unknownShares: 0, unreadable: 0, byStatus: { paid: 0, pending: 0, partially_refunded: 0, refunded: 0, failed: 0 } };
  for (const e of entries) {
    for (const r of e.amount === null ? [] : e.refunds) if (inside(r.at, range)) sum.refunded += r.amount;
    if (!inside(dateOf(e), range)) continue;
    if (e.status in sum.byStatus) sum.byStatus[e.status]++;
    if (e.amount === null) sum.unreadable++;
    if (!e.paidAt || e.amount === null) continue;
    sum.collected += e.amount;
    sum.payments++;
    if (e.commission === null || e.hostShare === null) sum.unknownShares++;
    sum.commission += e.commission ?? 0;
    sum.hostShare += e.hostShare ?? 0;
  }
  return sum;
}

export interface Balance { due: number; count: number; unknown: number; overdue: number; overdueCount: number }
/** What hosts are still owed right now: a balance, whatever period is on screen. */
export function outstanding(entries: readonly Entry[], now: Date): Balance {
  const sum: Balance = { due: 0, count: 0, unknown: 0, overdue: 0, overdueCount: 0 };
  for (const e of entries) {
    if (!owed(e)) continue;
    sum.count++;
    if (e.hostShare === null) sum.unknown++;
    sum.due += e.hostShare ?? 0;
    if (e.payoutDueAt && Date.parse(e.payoutDueAt) < now.getTime()) {
      sum.overdue += e.hostShare ?? 0;
      sum.overdueCount++;
    }
  }
  return sum;
}

/** The payment a booking's row speaks for: the newest one that was received, or else the newest one. */
export function mainPayment(entries: readonly Entry[]): Entry | null {
  const newest = (list: readonly Entry[]) => list.reduce<Entry | null>((a, b) => (!a || b.createdAt > a.createdAt ? b : a), null);
  return newest(entries.filter((e) => e.paidAt)) ?? newest(entries);
}

/** Money received per bar of the chart. */
export const bars = (entries: readonly Entry[], ranges: readonly Range[]) =>
  ranges.map((range) => { const { collected, payments } = totals(entries, range); return { ...range, collected, payments }; });
