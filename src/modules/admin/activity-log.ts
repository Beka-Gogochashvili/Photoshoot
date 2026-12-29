import "server-only";
import type { Document, Filter } from "mongodb";
import type { LocalizedText } from "@/i18n/config";
import { db } from "@/lib/db";
import type { RecordKind } from "@/components/admin/record-link";
import { demoSpaces } from "@/modules/demo/locations";
import { onlyAdmin } from "./access";
import { after, merge, SOURCES, type ActivityTarget, type Place, type Source } from "./activity";
import { auditLogs } from "./audit";
import { bookings, storedSpaces } from "./business";
import { CAPTURED, toEntry, type Range } from "./ledger";
import { contains, toId } from "./query";
import type { AuditAction, AuditLog, Booking, Payment } from "./records";

/** One entry of the feed: what admins did (`log`), and what guests, partners and the payment provider did (everything else). */
export interface Activity extends Place {
  target: ActivityTarget;
  name: string | LocalizedText | null; // a person, a partner or a space
  reference?: string; // of the booking
  by?: string;
  amount?: number | null;
  log?: { action: AuditAction; from?: string; to?: string };
  link: { record: RecordKind; id: string } | { href: string } | null;
}
export interface ActivityQuery { q?: string; target?: ActivityTarget; range?: Range; cursor?: Place | null; limit: number }

/** Where each kind comes from. `date`: when it happened. `first`: stages that make the date where none is stored. */
const FROM: Record<Exclude<Source, "log">, { collection: string; target: ActivityTarget; date: string; first?: Document[]; fields: string[] }> = {
  booking: { collection: "bookings", target: "booking", date: "createdAt", fields: ["reference", "spaceId", "spaceTitle", "guestId", "guestName"] },
  payment: { collection: "payments", target: "payment", date: "paidAt", first: [{ $match: { status: { $in: CAPTURED } } }, { $set: { paidAt: { $ifNull: ["$paidAt", "$createdAt"] } } }], fields: ["bookingId", "amount", "currency", "status", "createdAt"] },
  refund: { collection: "payments", target: "payment", date: "refunds.at", first: [{ $match: { "refunds.0": { $exists: true } } }, { $unwind: { path: "$refunds", includeArrayIndex: "index" } }, { $set: { _id: { $concat: [{ $toString: "$_id" }, "-", { $toString: "$index" }] } } }], fields: ["bookingId", "amount", "currency", "status", "createdAt", "refunds"] },
  photo: { collection: "shootPhotos", target: "photo", date: "createdAt", fields: ["slug", "userId"] },
  user: { collection: "user", target: "user", date: "createdAt", fields: ["name"] },
  space: { collection: "spaces", target: "space", date: "addedAt", first: [{ $set: { addedAt: { $toDate: "$_id" } } }], fields: ["title"] }, // a space has no creation date of its own
  partner: { collection: "hostProfiles", target: "partner", date: "createdAt", fields: ["name"] },
  dispute: { collection: "disputes", target: "dispute", date: "createdAt", fields: ["bookingId"] },
};
const LOG_FIELDS = ["actorName", "action", "target", "targetId", "targetName", "from", "to"];
const LOGGED: readonly ActivityTarget[] = ["photo", "user", "space", "partner"];

/** What a search finds in each source: people, spaces, partners and booking references. */
async function matching(q: string): Promise<Record<Source, Filter<Document>>> {
  const has = contains(q);
  const [people, places] = await Promise.all([
    db.collection("user").distinct("_id", { name: has }),
    storedSpaces().find({ $or: [{ "title.en": has }, { "title.ka": has }] }, { projection: { slug: 1 } }).toArray(),
  ]);
  const spaceIds = places.map((s) => s._id);
  const words = q.toLowerCase();
  const slugs = [...places, ...demoSpaces.filter((s) => Object.values(s.title).some((title) => title.toLowerCase().includes(words)))].map((s) => s.slug);
  const booking: Filter<Document> = { $or: [{ reference: has }, { guestName: has }, { "spaceTitle.en": has }, { "spaceTitle.ka": has }, { guestId: { $in: people } }, { spaceId: { $in: spaceIds } }] };
  const ofBooking = { bookingId: { $in: await bookings().distinct("_id", booking as Filter<Booking>) } };
  return {
    log: { $or: [{ targetName: has }, { actorName: has }, { target: "space", targetId: { $in: spaceIds.map(String) } }, { target: "photo", targetName: { $in: slugs } }] },
    booking,
    payment: ofBooking,
    refund: ofBooking,
    dispute: ofBooking,
    photo: { $or: [{ slug: { $in: slugs } }, { userId: { $in: people.map(String) } }] },
    user: { name: has },
    space: { _id: { $in: spaceIds } },
    partner: { name: has },
  };
}

type Raw = Document & Place;

/** The newest entries of one source after the cursor, one more than a page needs. */
async function read(source: Source, { target, range, cursor, limit }: ActivityQuery, found?: Filter<Document>): Promise<Raw[]> {
  const { collection, date, first = [], fields } = source === "log" ? { collection: "auditLogs", date: "at", fields: LOG_FIELDS } : FROM[source];
  const all: Document[] = [{ [date]: { $type: "date" } }];
  if (range) all.push({ [date]: { $gte: range.from, $lt: range.to } });
  if (cursor) all.push(after(source, date, cursor, source === "refund" ? cursor.id : toId(cursor.id)));
  if (found) all.push(found);
  if (source === "log" && target) all.push({ target });
  if (source !== "log" && LOGGED.includes(FROM[source].target)) {
    // What an admin added is already in the log, with the admin's name.
    // shortcut: reads the ids of everything admins added; store `createdBy` on the record once that is tens of thousands.
    const added = await auditLogs().distinct("targetId", { action: "created", target: FROM[source].target as AuditLog["target"] });
    all.push({ _id: { $nin: added.flatMap((id) => toId(id) ?? []) } });
  }
  const documents = await db.collection(collection).aggregate([
    ...first,
    { $match: { $and: all } },
    { $sort: { [date]: -1, _id: -1 } },
    { $limit: limit + 1 },
    { $project: { ...Object.fromEntries(fields.map((f) => [f, 1])), happenedAt: `$${date}` } },
  ]).toArray();
  return documents.map((d) => ({ ...d, source, at: d.happenedAt.getTime(), id: String(d._id) }));
}

/**
 * One page of everything that happened, newest first. `next`: the cursor of the page after it.
 * shortcut: no indexes on the dates yet, so each source is scanned; add them once a collection has many thousands of documents.
 */
export async function listActivity(query: ActivityQuery): Promise<{ items: Activity[]; next: string | null }> {
  await onlyAdmin();
  const { q, target } = query;
  const wanted = SOURCES.filter((s) => !target || (s === "log" ? target !== "booking" && target !== "payment" : FROM[s].target === target));
  const found = q ? await matching(q) : undefined;
  const { items, next } = merge(await Promise.all(wanted.map((s) => read(s, query, found?.[s]))), query.limit);
  return { items: await named(items), next };
}

/** Adds names: three lookups however many entries there are. Names stored with the entry win. */
async function named(items: Raw[]): Promise<Activity[]> {
  const idsIn = (list: unknown[]) => [...new Set(list.map(String))].flatMap((id) => toId(id) ?? []);
  const known = items.filter((i) => i.source === "booking");
  const behind = idsIn(items.map((i) => i.bookingId));
  const all = [...known, ...(behind.length ? await bookings().find({ _id: { $in: behind } }, { projection: { reference: 1, spaceId: 1, spaceTitle: 1 } }).toArray() : [])];
  const byId = new Map(all.map((b) => [String(b._id), b as Document]));
  const spaceIds = idsIn([...all.filter((b) => !b.spaceTitle).map((b) => b.spaceId), ...items.filter((i) => i.target === "space").map((i) => i.targetId)]);
  const slugOf = (i: Raw): string | undefined => (i.source === "photo" ? i.slug : i.source === "log" && i.target === "photo" ? i.targetName : undefined);
  const slugs = [...new Set(items.flatMap((i) => slugOf(i) ?? []))];
  const people = idsIn([...items.filter((i) => i.source === "photo").map((i) => i.userId), ...known.filter((b) => !b.guestName).map((b) => b.guestId)]);
  const [spaces, users] = await Promise.all([
    spaceIds.length || slugs.length ? storedSpaces().find({ $or: [{ _id: { $in: spaceIds } }, { slug: { $in: slugs } }] }, { projection: { slug: 1, title: 1 } }).toArray() : [],
    people.length ? db.collection("user").find({ _id: { $in: people } }, { projection: { name: 1 } }).toArray() : [],
  ]);
  const title = (id: unknown) => spaces.find((s) => String(s._id) === String(id))?.title;
  const place = (slug: string) => (spaces.find((s) => s.slug === slug) ?? demoSpaces.find((s) => s.slug === slug))?.title ?? slug;
  const person = (id: unknown): string | undefined => users.find((u) => String(u._id) === String(id))?.name;
  const record = (kind: RecordKind, id: unknown) => ({ record: kind, id: String(id) });
  const photo = (id: string) => ({ href: `/admin/moderation?photo=${id}` });

  return items.map((i): Activity => {
    const at = { source: i.source, at: i.at, id: i.id };
    if (i.source === "log") {
      const { action, target, targetId, targetName, actorName, from, to } = i as unknown as AuditLog;
      const gone = action === "deleted" || action === "revoked";
      return {
        ...at, target, by: actorName, log: { action, from, to },
        name: target === "photo" ? place(targetName) : (target === "space" && title(targetId)) || targetName,
        link: gone ? null : target === "photo" ? photo(targetId) : target === "dispute" ? { href: "/admin/disputes" } : target === "space" || target === "partner" || target === "user" ? record(target, targetId) : null,
      };
    }
    const { target } = FROM[i.source];
    switch (i.source) {
      case "photo": return { ...at, target, name: place(i.slug), by: person(i.userId), link: photo(i.id) };
      case "user": return { ...at, target, name: i.name, link: record("user", i.id) };
      case "partner": return { ...at, target, name: i.name, link: record("partner", i.id) };
      case "space": return { ...at, target, name: i.title, link: record("space", i.id) };
    }
    // The rest are about a booking.
    const bookingId = i.source === "booking" ? i.id : String(i.bookingId);
    const booking = byId.get(bookingId);
    const about = { ...at, target, name: booking ? booking.spaceTitle ?? title(booking.spaceId) ?? null : null, reference: booking && (booking.reference || `…${bookingId.slice(-6)}`) };
    if (i.source === "booking") return { ...about, by: i.guestName || person(i.guestId), link: record("booking", bookingId) };
    if (i.source === "dispute") return { ...about, link: { href: "/admin/disputes" } };
    const payment = i as unknown as Payment;
    const entry = toEntry(i.source === "refund" ? { ...payment, refunds: [i.refunds] } : { ...payment, refunds: undefined });
    return { ...about, amount: i.source === "refund" && entry.amount !== null ? entry.refunded : entry.amount, link: booking ? record("booking", bookingId) : null };
  });
}
