import "server-only";
import { money } from "@/app/admin/format";
import type { RecordKind } from "@/components/admin/record-link";
import { adminCopy } from "@/i18n/admin/common";
import type { Locale } from "@/i18n/config";
import { db } from "@/lib/db";
import { onlyAdmin } from "./access";
import { bookings, hostProfiles, payments, storedSpaces } from "./business";
import { contains, toId } from "./query";

export interface Found { id: string; kind: RecordKind; title: string; note: string }
export interface FoundGroup { name: "spaces" | "partners" | "user" | "bookings" | "transactions"; items: Found[] }
const EACH = 5;

/**
 * The first few records of each kind whose name, email or number contains the text, or whose id it is. Only what the list shows is read.
 * shortcut: "contains" reads whole collections; use a search index once one holds many thousands of documents.
 */
export async function searchRecords(q: string, locale: Locale): Promise<FoundGroup[]> {
  await onlyAdmin();
  const copy = adminCopy[locale];
  const has = contains(q);
  const id = toId(q);
  const byId = id ? [{ _id: id }] : [];
  const newest = { _id: -1 } as const;
  const [spaces, partners, people, booked] = await Promise.all([
    storedSpaces().find({ $or: [{ "title.en": has }, { "title.ka": has }, { slug: has }, ...byId] }, { projection: { title: 1, slug: 1, status: 1 } }).sort(newest).limit(EACH).toArray(),
    hostProfiles().find({ $or: [{ name: has }, { email: has }, ...byId] }, { projection: { name: 1, email: 1 } }).sort(newest).limit(EACH).toArray(),
    db.collection("user").find({ $or: [{ name: has }, { email: has }, ...byId] }, { projection: { name: 1, email: 1 } }).sort(newest).limit(EACH).toArray(),
    bookings().find({ $or: [{ reference: has }, { guestName: has }, { hostName: has }, { "spaceTitle.en": has }, { "spaceTitle.ka": has }, ...byId] }, { projection: { reference: 1, guestName: 1, status: 1 } }).sort(newest).limit(EACH).toArray(),
  ]);
  // A transaction is found by the number of its booking, or by its own id.
  const referenced = await bookings().find({ reference: has }, { projection: { reference: 1 } }).sort(newest).limit(EACH).toArray();
  const paid = await payments().find({ $or: [{ bookingId: { $in: referenced.map((b) => b._id) } }, ...(id ? [{ _id: id }, { bookingId: id }] : [])] }, { projection: { bookingId: 1, amount: 1, currency: 1, status: 1 } }).sort(newest).limit(EACH).toArray();
  const unnamed = paid.map((p) => p.bookingId).filter((b) => !referenced.some((r) => r._id.equals(b)));
  const references = new Map([...referenced, ...(unnamed.length ? await bookings().find({ _id: { $in: unnamed } }, { projection: { reference: 1 } }).toArray() : [])].map((b) => [String(b._id), b.reference]));
  const reference = (_id: unknown, text?: string) => text || `…${String(_id).slice(-6)}`;

  const groups: FoundGroup[] = [
    { name: "spaces", items: spaces.map((s) => ({ id: String(s._id), kind: "space", title: s.title?.[locale] || s.title?.en || s.slug, note: copy.space[(s.status ?? "published") as keyof typeof copy.space] ?? "" })) },
    { name: "partners", items: partners.map((p) => ({ id: String(p._id), kind: "partner", title: p.name, note: p.email })) },
    { name: "user", items: people.map((u) => ({ id: String(u._id), kind: "user", title: String(u.name || u.email), note: String(u.email) })) },
    { name: "bookings", items: booked.map((b) => ({ id: String(b._id), kind: "booking", title: reference(b._id, b.reference), note: [b.guestName, copy.booking[b.status]].filter(Boolean).join(" · ") })) },
    { name: "transactions", items: paid.map((p) => ({ id: String(p.bookingId), kind: "booking", title: reference(p.bookingId, references.get(String(p.bookingId))), note: `${money(p.currency === "GEL" && Number.isSafeInteger(p.amount) ? p.amount : null)} · ${copy.payment[p.status] ?? p.status}` })) },
  ];
  return groups.filter((g) => g.items.length);
}
