import type { AuditTarget } from "./records";

/**
 * The activity feed's order and pages. It is read from several collections: each gives its newest entries after the cursor,
 * and `merge` keeps the newest of all. Pure, so the tests can run it.
 */
export const SOURCES = ["log", "booking", "payment", "refund", "photo", "user", "space", "partner", "dispute"] as const;
export type Source = (typeof SOURCES)[number];
/** What the feed can be narrowed to. Refunds belong to payments. */
export const ACTIVITY_TARGETS = ["booking", "payment", "space", "partner", "user", "photo", "dispute", "session", "account", "verification"] as const satisfies readonly (AuditTarget | "booking" | "payment")[];
export type ActivityTarget = (typeof ACTIVITY_TARGETS)[number];

/** One entry's place in the feed: newest first, then by source, then by id. No two entries share one. */
export interface Place { source: Source; at: number; id: string }
const rank = (source: Source) => SOURCES.indexOf(source);
const inOrder = (a: Place, b: Place) => b.at - a.at || rank(a.source) - rank(b.source) || (a.id < b.id ? 1 : -1);

export const toCursor = ({ at, source, id }: Place) => `${at}_${source}_${id}`;
export function parseCursor(text: string): Place | null {
  const [, at, source, id] = /^(\d{1,15})_([a-z]+)_([0-9a-f]{24}(?:-\d{1,4})?)$/.exec(text) ?? [];
  return SOURCES.includes(source as Source) ? { at: Number(at), source: source as Source, id } : null;
}

/** The part of one source that comes after the cursor, as a MongoDB filter. `id`: the cursor's id as that source stores it. */
export function after(source: Source, field: string, cursor: Place, id: unknown) {
  const at = new Date(cursor.at);
  if (source === cursor.source) return { $or: [{ [field]: { $lt: at } }, { [field]: at, _id: { $lt: id } }] };
  return { [field]: rank(source) > rank(cursor.source) ? { $lte: at } : { $lt: at } };
}

/** One page. Every source must have been asked for `limit + 1` entries: the extra one tells whether there is a next page. */
export function merge<T extends Place>(sources: readonly (readonly T[])[], limit: number): { items: T[]; next: string | null } {
  const all = sources.flat().sort(inOrder);
  const items = all.slice(0, limit);
  return { items, next: all.length > limit ? toCursor(items[items.length - 1]) : null };
}
