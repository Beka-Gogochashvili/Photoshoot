import assert from "node:assert/strict";
import { test } from "node:test";
import { after, merge, parseCursor, SOURCES, toCursor } from "./activity.ts";

const hex = (n) => n.toString(16).padStart(24, "0");
/** The few MongoDB operators `after` uses, on { at, _id }. */
const fits = (doc, filter) => Object.entries(filter).every(([key, want]) => {
  if (key === "$or") return want.some((f) => fits(doc, f));
  if (want instanceof Date) return doc[key].getTime() === want.getTime();
  return Object.entries(want).every(([op, value]) => (op === "$lt" ? doc[key] < value : doc[key] <= value));
});
const read = (entries, source, cursor, limit) => entries
  .filter((e) => e.source === source && (!cursor || fits({ at: new Date(e.at), _id: e.id }, after(source, "at", cursor, cursor.id))))
  .sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1))
  .slice(0, limit + 1);

test("pages show every entry once and in order, also when many share a moment", () => {
  const entries = Array.from({ length: 60 }, (_, i) => ({ source: SOURCES[i % 5], at: 1000 + (i % 7 < 4 ? 0 : i % 3), id: hex(i) }));
  const seen = [];
  let cursor = null;
  for (let page = 0; page < 20; page++) {
    const { items, next } = merge(SOURCES.map((s) => read(entries, s, cursor, 7)), 7);
    seen.push(...items);
    if (!next) break;
    assert.equal(items.length, 7);
    cursor = parseCursor(next);
  }
  assert.equal(seen.length, 60);
  assert.equal(new Set(seen.map(toCursor)).size, 60);
  assert.deepEqual(seen, merge([entries], 60).items);
});

test("a full last page has no next one", () => {
  const entries = [1, 2].map((n) => ({ source: "log", at: n, id: hex(n) }));
  assert.equal(merge([entries], 2).next, null);
  assert.deepEqual(merge([], 5), { items: [], next: null });
});

test("a cursor survives the address, and a made-up one is ignored", () => {
  const place = { at: 1767000000000, source: "refund", id: `${hex(9)}-1` };
  assert.deepEqual(parseCursor(toCursor(place)), place);
  for (const bad of ["", "2", "1_log_x", `1_other_${hex(1)}`, `-1_log_${hex(1)}`, `1_log_${hex(1)}$`]) assert.equal(parseCursor(bad), null);
});
