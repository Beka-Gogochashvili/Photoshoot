import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// The app's bundler finds "./ledger"; Node needs the extension.
registerHooks({ resolve: (path, context, next) => next(/^\.\/[\w-]+$/.test(path) ? `${path}.ts` : path, context) });
const { matching, parseBookingQuery, parseTransactionQuery, sorted } = await import("./finance-query.ts");
const { bars, dateOf, inside, outstanding, toEntry, totals } = await import("./ledger.ts");
const { bucketsOf } = await import("./period.ts");

const now = new Date("2026-12-29T10:00:00Z");
const query = (params) => parseTransactionQuery(params, now);
const payment = (_id, at, over = {}) => toEntry({ _id, bookingId: `b-${_id}`, provider: "test", currency: "GEL", amount: 10_000, split: { platform: 1500, host: 8500 }, status: "paid", createdAt: new Date(at), paidAt: new Date(at), payout: { status: "due" }, ...over });
const all = [
  payment("first", "2026-11-29T20:00:00Z"), // 30 November, 00:00 in Tbilisi: the first moment of the last 30 days
  payment("before", "2026-11-29T19:59:59Z", { status: "refunded", refunds: [{ amount: 10_000, at: new Date("2026-12-02T10:00:00Z") }] }),
  payment("part", "2026-12-10T10:00:00Z", { amount: 72_000, split: { platform: 10_800, host: 61_200 }, status: "partially_refunded", refunds: [{ amount: 18_000, at: new Date("2026-12-12T10:00:00Z"), split: { platform: 2700, host: 15_300 } }] }),
  payment("nosplit", "2026-12-28T10:00:00Z", { split: undefined, payout: { status: "failed" } }),
  payment("sent", "2026-12-29T09:00:00Z", { amount: 5000, split: { platform: 750, host: 4250 }, payout: { status: "transferred" } }),
  payment("waiting", "2026-12-29T09:30:00Z", { status: "pending", paidAt: undefined, amount: 7000 }),
];
const rowsOf = (params, bookings = new Map()) => {
  const q = query(params);
  const found = matching(all, q, bookings);
  return { q, ids: sorted(found.filter((e) => inside(dateOf(e), q.range ?? undefined)), q).map((e) => e.id), sum: totals(found, q.range ?? undefined) };
};

test("the table, its totals and the overview agree, whatever the filter", () => {
  const { q, ids, sum } = rowsOf({});
  assert.deepEqual(ids, ["waiting", "sent", "nosplit", "part", "first"]); // not "before": one second too early
  assert.deepEqual(sum, totals(all, q.period));
  assert.deepEqual([sum.collected, sum.refunded, sum.commission, sum.hostShare, sum.unknownShares], [97_000, 28_000, 10_350, 58_650, 1]);
  for (const [status, count] of Object.entries(sum.byStatus)) assert.equal(rowsOf({ status }).ids.length, count);
});

test("a bar holds exactly the payments its height shows", () => {
  const { period } = query({});
  bars(all, bucketsOf(period)).forEach((bar, i) => {
    const { sum } = rowsOf({ bar: String(i) });
    assert.deepEqual([sum.collected, sum.payments], [bar.collected, bar.payments]);
  });
  for (const bar of ["-1", "6", "99", "x", "1.5"]) assert.equal(query({ bar }).bar, undefined);
});

test("what is owed doesn't depend on the period or a bar", () => {
  const { q, ids, sum } = rowsOf({ payout: "open", period: "today", bar: "1" });
  assert.deepEqual([q.range, q.bar], [null, undefined]);
  assert.deepEqual(ids, ["nosplit", "part", "first"]);
  const balance = outstanding(all, now);
  assert.deepEqual([sum.hostShare, ids.length], [balance.due, balance.count]);
  assert.deepEqual(rowsOf({ payout: "failed" }).ids, ["nosplit"]);
  assert.deepEqual(rowsOf({ payout: "transferred", period: "today" }).ids, ["sent"]);
});

test("partner, space and search look at the booking", () => {
  const booking = (partner, space, title, name) => ({ reference: "FS-1", partner: { id: partner, name: "Loft 27" }, space: { id: space, title: { en: title, ka: "ლოფტი" } }, customer: { name } });
  const bookings = new Map([["b-sent", booking("p1", "s1", "Old loft", "Nino")], ["b-part", booking("p2", "s2", "Casa Vake", "Ana")]]);
  assert.deepEqual(rowsOf({ partner: "P1" }, bookings).ids, ["sent"]);
  assert.deepEqual(rowsOf({ space: "s2" }, bookings).ids, ["part"]);
  assert.deepEqual(rowsOf({ q: " casa " }, bookings).ids, ["part"]);
  assert.deepEqual(rowsOf({ q: "ლოფტი", partner: "p2" }, bookings).ids, ["part"]);
  assert.deepEqual(rowsOf({ q: ".*" }, bookings).ids, []); // text, never a pattern
  assert.deepEqual(rowsOf({ partner: "nobody" }, bookings).ids, []);
});

test("sorts by amount, and reads only what it knows from the address", () => {
  assert.deepEqual(rowsOf({ sort: "amount", dir: "asc" }).ids, ["sent", "waiting", "first", "nosplit", "part"]);
  const { status, payout, sort, dir, page } = query({ status: "stolen", payout: ["x"], sort: "$where", dir: "up", page: "-2" });
  assert.deepEqual([status, payout, sort, dir, page], [undefined, undefined, "date", "desc", 1]);
  assert.deepEqual(parseBookingQuery({ status: "confirmed", payment: "nope", customer: "c", sort: "start", dir: "asc", page: "3" }), { statuses: ["confirmed"], payment: undefined, hostId: undefined, spaceId: undefined, guestId: "c", q: undefined, sort: "start", dir: "asc", page: 3 });
  assert.deepEqual(parseBookingQuery({ tab: "waiting" }).statuses, ["pending_payment", "awaiting_host"]);
  assert.deepEqual(parseBookingQuery({ tab: "held", status: "completed" }).statuses, ["completed"]);
  assert.deepEqual(parseBookingQuery({ tab: "held", status: "expired" }).statuses, ["confirmed", "completed"]); // never a row from outside the open tab
  assert.equal(parseBookingQuery({ tab: "constructor" }).statuses, undefined);
});
