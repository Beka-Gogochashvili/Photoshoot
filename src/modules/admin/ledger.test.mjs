import assert from "node:assert/strict";
import { test } from "node:test";
import { bars, mainPayment, outstanding, toEntry, totals } from "./ledger.ts";
import { bucketsOf, parsePeriod, startOf } from "./period.ts";

const at = (day) => new Date(`2026-12-${day}T10:00:00Z`);
const payment = (over) => ({ _id: "p", bookingId: "b", provider: "test", currency: "GEL", amount: 10_000, split: { platform: 1500, host: 8500 }, status: "paid", createdAt: at("10"), paidAt: at("10"), payout: { status: "due", dueAt: at("20") }, ...over });
const entries = (...list) => list.map((p) => toEntry(payment(p)));

test("a paid payment counts once, with the shares that were recorded", () => {
  const t = totals(entries({}, { status: "pending", paidAt: undefined }, { status: "failed", paidAt: undefined }));
  assert.deepEqual([t.collected, t.payments, t.commission, t.hostShare, t.refunded], [10_000, 1, 1500, 8500, 0]);
  assert.deepEqual(t.byStatus, { paid: 1, pending: 1, partially_refunded: 0, refunded: 0, failed: 1 });
});

test("shares are never worked out: a missing split is unknown, not 0", () => {
  const [e] = entries({ split: undefined });
  assert.equal(e.commission, null);
  const t = totals([e]);
  assert.deepEqual([t.collected, t.commission, t.unknownShares], [10_000, 0, 1]);
});

test("a partial refund takes from each side what the provider recorded", () => {
  const refund = { amount: 4000, at: at("12") };
  const [split, bare] = entries({ status: "partially_refunded", refunds: [{ ...refund, split: { platform: 600, host: 3400 } }] }, { status: "partially_refunded", refunds: [refund] });
  assert.deepEqual([split.commission, split.hostShare, split.refunded], [900, 5100, 4000]);
  assert.deepEqual([bare.commission, bare.hostShare], [null, null]);
});

test("a full refund leaves nothing to share or to pay out", () => {
  const all = entries({ status: "refunded" });
  const t = totals(all);
  assert.deepEqual([t.collected, t.refunded, t.commission, t.hostShare], [10_000, 10_000, 0, 0]);
  assert.equal(outstanding(all, at("25")).count, 0);
});

test("a refund belongs to the day it was made", () => {
  const all = entries({ status: "refunded", refunds: [{ amount: 10_000, at: at("15") }] });
  const t = (from, to) => totals(all, { from: at(from), to: at(to) });
  assert.deepEqual([t("09", "12").collected, t("09", "12").refunded], [10_000, 0]);
  assert.deepEqual([t("14", "16").collected, t("14", "16").refunded], [0, 10_000]);
});

test("what is owed is a balance: due and failed transfers, overdue only past a recorded date", () => {
  const all = entries({}, { payout: { status: "failed" } }, { payout: { status: "transferred" } }, { payout: undefined }, { split: undefined });
  assert.deepEqual(outstanding(all, at("25")), { due: 17_000, count: 3, unknown: 1, overdue: 8500, overdueCount: 2 });
});

test("amounts that aren't whole tetri in GEL stay out of every sum", () => {
  for (const bad of [{ amount: 99.5 }, { amount: "100" }, { amount: -1 }, { currency: "USD" }, { refunds: [{ amount: 0.5, at: at("12") }] }]) {
    const t = totals(entries(bad));
    assert.deepEqual([t.collected, t.commission, t.refunded, t.unreadable], [0, 0, 0, 1]);
  }
});

test("a booking speaks through its received payment", () => {
  const list = entries({ _id: "late", status: "failed", paidAt: undefined, createdAt: at("12") }, { _id: "good" });
  assert.equal(mainPayment(list).id, "good");
  assert.equal(mainPayment([]), null);
});

test("periods are Tbilisi days, and the bars add up to the period", () => {
  const now = new Date("2026-12-28T21:00:00Z"); // already the 29th in Tbilisi
  const p = (params) => parsePeriod(params, now);
  assert.deepEqual([p({}).key, p({}).first, p({}).last], ["30", "2026-11-30", "2026-12-29"]);
  assert.deepEqual([p({ period: "today" }).first, p({ period: "month" }).first, p({ period: "previous" }).first, p({ period: "previous" }).last], ["2026-12-29", "2026-12-01", "2026-11-01", "2026-11-30"]);
  assert.deepEqual([p({ period: "custom", from: "2026-12-05", to: "2026-12-05" }).first, p({ period: "custom", from: "2026-02-30", to: "2026-03-05" }).key, p({ period: "custom", from: "2026-12-06", to: "2026-12-05" }).key], ["2026-12-05", "30", "30"]);
  assert.equal(startOf("2026-13-01"), null);
  const all = entries({}, { paidAt: at("28") }, { paidAt: at("01") });
  for (const params of [{}, { period: "7" }, { period: "90" }, { period: "month" }]) {
    const period = p(params);
    const parts = bucketsOf(period);
    assert.ok(parts.length >= 5 && parts.length <= 13);
    assert.equal(bars(all, parts).reduce((sum, b) => sum + b.collected, 0), totals(all, period).collected);
  }
});
