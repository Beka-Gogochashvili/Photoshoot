import "server-only";
import { db } from "@/lib/db";
import { isConnected, onlyAdmin } from "./access";
import { bookings, disputes, openPayouts, payments, paymentsIn, storedSpaces } from "./business";
import { outstanding, totals } from "./ledger";
import { parsePeriod } from "./period";

/** How much of everything there is, of all time. `bookings` and `paid` null: not connected yet. */
export async function operations() {
  await onlyAdmin();
  const [total, connected, paid, roles, spaces, published] = await Promise.all([
    isConnected("bookings").then((yes) => (yes ? bookings().countDocuments() : null)),
    isConnected("payments"),
    payments().aggregate<{ count: number }>([{ $match: { status: "paid" } }, { $group: { _id: "$bookingId" } }, { $count: "count" }]).next(), // the bookings the "Paid" filter finds
    db.collection("user").aggregate<{ _id: string | null; count: number }>([{ $group: { _id: "$role", count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }]).toArray(),
    storedSpaces().countDocuments(),
    storedSpaces().countDocuments({ status: { $in: [null as unknown as string, "published"] } }), // without a status: published
  ]);
  return { bookings: total === null ? null : { total, paid: connected ? paid?.count ?? 0 : null }, roles: roles.map((r) => ({ role: r._id, count: r.count })), spaces: { total: spaces, published } };
}

/** What waits for an admin besides photos. Failed payments are those of the finances page's usual period, so its list shows the same ones. */
export async function waiting() {
  await onlyAdmin();
  const now = new Date();
  const [spaces, open, recent, owed] = await Promise.all([
    storedSpaces().countDocuments({ status: "pending_review" }),
    disputes().countDocuments({ status: "open" }),
    paymentsIn(parsePeriod({}, now)),
    openPayouts(),
  ]);
  return { spaces, disputes: open, payments: totals(recent ?? [], parsePeriod({}, now)).byStatus.failed, payouts: outstanding(owed ?? [], now) };
}
