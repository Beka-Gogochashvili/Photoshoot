import "server-only";
import type { Filter } from "mongodb";
import { cache } from "react";
import { db } from "@/lib/db";
import type { LocalizedText } from "@/i18n/config";
import type { Space } from "@/modules/spaces/types";
import { isConnected, onlyAdmin } from "./access";
import { mainPayment, toEntry, type Entry, type Range } from "./ledger";
import { contains, toId } from "./query";
import type { Booking, BookingStatus, Dispute, HostProfile, Payment, PaymentStatus } from "./records";

/** Reads bookings, payments and the people and places behind them. Nothing here writes. */
export const bookings = () => db.collection<Booking>("bookings");
export const payments = () => db.collection<Payment>("payments");
export const disputes = () => db.collection<Dispute>("disputes");
export const hostProfiles = () => db.collection<HostProfile>("hostProfiles");
/** A stored space, with the fields only the panel uses. */
export type StoredSpace = Space & { hostId?: HostProfile["_id"]; status?: string };
export const storedSpaces = () => db.collection<StoredSpace>("spaces");

export const PAGE_SIZE = 25;
export interface Ref { id: string; name: string }
export interface SpaceRef { id: string; title: LocalizedText | null }
export interface BookingView {
  id: string;
  reference: string;
  status: BookingStatus;
  createdAt: string;
  start: string;
  end: string;
  hours: number;
  customer: Ref & { email?: string };
  partner: Ref;
  space: SpaceRef;
  price: { subtotal: number | null; discount: number | null; total: number | null; commission: number | null; hostNet: number | null };
  payments: Entry[];
  payment: Entry | null; // the one to show in a row
}

const tetri = (n: unknown) => (typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : null);
const ids = <T extends { toHexString(): string }>(list: (T | undefined)[]) => [...new Map(list.flatMap((id) => (id ? [[id.toHexString(), id]] : []))).values()];

/** Adds names and payments to bookings: three lookups however many bookings there are. Names on the booking itself win. */
async function view(list: Booking[], known?: Entry[]): Promise<BookingView[]> {
  if (!list.length) return [];
  const [people, hosts, places, entries] = await Promise.all([
    db.collection("user").find({ _id: { $in: ids(list.map((b) => b.guestId)) } }, { projection: { name: 1, email: 1 } }).toArray(),
    hostProfiles().find({ _id: { $in: ids(list.map((b) => b.hostId)) } }, { projection: { name: 1 } }).toArray(),
    storedSpaces().find({ _id: { $in: ids(list.map((b) => b.spaceId)) } }, { projection: { title: 1 } }).toArray(),
    known ?? entriesOf(list.map((b) => b._id)),
  ]);
  const byId = <T extends { _id: unknown }>(rows: T[]) => new Map(rows.map((r) => [String(r._id), r]));
  const [guests, partners, spaces] = [byId(people), byId(hosts), byId(places)];
  const byBooking = Map.groupBy(entries, (e) => e.bookingId);
  return list.map((b) => {
    const paid = byBooking.get(String(b._id)) ?? [];
    const guest = guests.get(String(b.guestId));
    return {
      id: String(b._id),
      reference: b.reference || `…${String(b._id).slice(-6)}`,
      status: b.status,
      createdAt: b.createdAt.toISOString(),
      start: b.start.toISOString(),
      end: b.end.toISOString(),
      hours: Math.round(((b.end.getTime() - b.start.getTime()) / 3_600_000) * 10) / 10,
      customer: { id: String(b.guestId), name: b.guestName || String(guest?.name ?? "—"), email: guest?.email },
      partner: { id: String(b.hostId), name: b.hostName || partners.get(String(b.hostId))?.name || "—" },
      space: { id: String(b.spaceId), title: b.spaceTitle ?? spaces.get(String(b.spaceId))?.title ?? null },
      price: { subtotal: tetri(b.price?.subtotal), discount: b.price?.discount === undefined ? 0 : tetri(b.price.discount), total: tetri(b.price?.total), commission: tetri(b.price?.commission), hostNet: tetri(b.price?.hostNet) },
      payments: paid,
      payment: mainPayment(paid),
    };
  });
}

const MONEY = { projection: { providerRef: 0 } } as const;
const entriesOf = async (bookingIds: Booking["_id"][]) => (await payments().find({ bookingId: { $in: bookingIds } }, MONEY).toArray()).map(toEntry);

/**
 * Every payment that can count in a period: received, made or refunded in it. null: payments aren't connected yet.
 * shortcut: a period's payments are added up in memory; use a $group pipeline once a period holds more than about 50,000.
 */
export const loadPayments = cache(async (from: number, to: number): Promise<Entry[] | null> => {
  if (!(await isConnected("payments"))) return null;
  const during = { $gte: new Date(from), $lt: new Date(to) };
  return (await payments().find({ $or: [{ paidAt: during }, { createdAt: during }, { "refunds.at": during }] }, MONEY).sort({ createdAt: -1, _id: -1 }).toArray()).map(toEntry);
});
export const paymentsIn = (range: Range) => loadPayments(range.from.getTime(), range.to.getTime());

/** Payments whose host share hasn't reached the host yet, from any time. null: not connected. */
export const openPayouts = cache(async (): Promise<Entry[] | null> => {
  if (!(await isConnected("payments"))) return null;
  return (await payments().find({ "payout.status": { $in: ["due", "failed"] } }, MONEY).toArray()).map(toEntry);
});

/** The bookings behind these payments, by booking id. */
export async function bookingsOf(entries: readonly Entry[]): Promise<Map<string, BookingView>> {
  await onlyAdmin();
  const wanted = [...new Set(entries.map((e) => e.bookingId))].flatMap((id) => toId(id) ?? []);
  const found = await view(await bookings().find({ _id: { $in: wanted } }).toArray(), [...entries]);
  return new Map(found.map((b) => [b.id, b]));
}

/** All bookings and payments of some partners or spaces, for their lifetime figures. null: bookings aren't connected yet. */
export async function historyOf(by: "hostId" | "spaceId", of: string[]): Promise<{ owner: string; bookingId: string; entries: Entry[] }[] | null> {
  if (!(await isConnected("bookings"))) return null;
  const list = await bookings().find({ [by]: { $in: of.flatMap((id) => toId(id) ?? []) } } as Filter<Booking>, { projection: { [by]: 1 } }).toArray();
  const entries = Map.groupBy(await entriesOf(list.map((b) => b._id)), (e) => e.bookingId);
  return list.map((b) => ({ owner: String(b[by]), bookingId: String(b._id), entries: entries.get(String(b._id)) ?? [] }));
}

export interface BookingQuery {
  range?: Range; // when the booking was made
  statuses?: readonly BookingStatus[];
  payment?: PaymentStatus;
  hostId?: string;
  spaceId?: string;
  guestId?: string;
  q?: string; // reference, customer, partner or space
  sort?: "createdAt" | "start";
  dir?: "asc" | "desc";
  page?: number;
  limit?: number;
}

/** One page of bookings, newest first. null: bookings aren't connected yet. */
export async function listBookings({ range, statuses, payment, hostId, spaceId, guestId, q, sort = "createdAt", dir = "desc", page = 1, limit = PAGE_SIZE }: BookingQuery) {
  if (!(await isConnected("bookings"))) return null;
  const all: Filter<Booking>[] = [];
  if (range) all.push({ createdAt: { $gte: range.from, $lt: range.to } });
  if (statuses?.length) all.push({ status: { $in: [...statuses] } });
  if (payment) all.push({ _id: { $in: await payments().distinct("bookingId", { status: payment }) } });
  for (const [key, value] of Object.entries({ hostId, spaceId, guestId })) if (value !== undefined) all.push({ [key]: toId(value) ?? { $in: [] } } as Filter<Booking>);
  if (q) {
    const has = contains(q);
    const [people, hosts, places] = await Promise.all([
      db.collection("user").distinct("_id", { $or: [{ name: has }, { email: has }] }),
      hostProfiles().distinct("_id", { name: has }),
      storedSpaces().distinct("_id", { $or: [{ "title.en": has }, { "title.ka": has }] }),
    ]);
    all.push({ $or: [{ reference: has }, { guestName: has }, { hostName: has }, { "spaceTitle.en": has }, { "spaceTitle.ka": has }, { guestId: { $in: people } }, { hostId: { $in: hosts } }, { spaceId: { $in: places } }] });
  }
  const filter: Filter<Booking> = all.length ? { $and: all } : {};
  const total = await bookings().countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / limit));
  const at = Math.min(Math.max(1, page), pages);
  const direction = dir === "asc" ? 1 : -1;
  const found = await bookings().find(filter).sort({ [sort]: direction, _id: direction }).skip((at - 1) * limit).limit(limit).toArray();
  return { rows: await view(found), total, page: at, pages };
}

export async function getBooking(id: string): Promise<BookingView | null> {
  const _id = toId(id);
  if (!_id || !(await isConnected("bookings"))) return null;
  const found = await bookings().findOne({ _id });
  return found ? (await view([found]))[0] : null;
}
