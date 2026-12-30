import "server-only";
import { db } from "@/lib/db";
import type { LocalizedText } from "@/i18n/config";
import { onlyAdmin } from "./access";
import { bookingsOf, disputes, hostProfiles, openPayouts, PAGE_SIZE, paymentsIn, storedSpaces, type BookingView } from "./business";
import { matching, parseTransactionQuery, sorted, type Params, type TransactionQuery } from "./finance-query";
import { dateOf, inside, totals, type Entry, type Totals } from "./ledger";
import { toId } from "./query";

export { bookingTab, parseBookingQuery } from "./finance-query";

export interface Transactions extends TransactionQuery {
  rows: { entry: Entry; booking: BookingView | null }[]; // `booking.payments` holds only the payments looked at here
  totals: Totals; // of every row, not only this page
  total: number;
  pages: number;
}

/** The transactions the address of the finances page asks for. `all`: without pages, for the CSV file. null: payments aren't connected yet. */
export async function listTransactions(params: Params, { all = false }: { all?: boolean } = {}): Promise<Transactions | null> {
  const query = parseTransactionQuery(params, new Date());
  const entries = query.range ? await paymentsIn(query.period) : await openPayouts();
  if (!entries) return null;
  const everyBooking = query.q || query.partner || query.space ? await bookingsOf(entries) : undefined;
  const found = matching(entries, query, everyBooking ?? new Map());
  const range = query.range ?? undefined;
  const list = sorted(found.filter((e) => inside(dateOf(e), range)), query);
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const shown = all ? list : list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const bookings = everyBooking ?? await bookingsOf(shown);
  return { ...query, page, pages, total: list.length, totals: totals(found, range), rows: shown.map((entry) => ({ entry, booking: bookings.get(entry.bookingId) ?? null })) };
}

/** Names for the filters that come as ids in the address. null: nothing has that id. */
export async function namesOf({ partner, space, customer }: { partner?: string; space?: string; customer?: string }) {
  await onlyAdmin();
  const [p, s, c] = [toId(partner), toId(space), toId(customer)];
  const [host, place, guest] = await Promise.all([
    p && hostProfiles().findOne({ _id: p }, { projection: { name: 1 } }),
    s && storedSpaces().findOne({ _id: s }, { projection: { title: 1 } }),
    c && db.collection("user").findOne({ _id: c }, { projection: { name: 1, email: 1 } }),
  ]);
  return { partner: host?.name ?? null, space: (place?.title ?? null) as LocalizedText | null, customer: guest ? String(guest.name || guest.email) : null };
}

/** The disputes about one booking, newest first. */
export async function disputesOf(bookingId: string) {
  await onlyAdmin();
  const _id = toId(bookingId);
  return _id ? disputes().find({ bookingId: _id }).sort({ createdAt: -1 }).toArray() : [];
}
