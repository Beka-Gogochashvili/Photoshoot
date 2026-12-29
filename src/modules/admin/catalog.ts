import "server-only";
import type { Filter } from "mongodb";
import { money } from "@/app/admin/format";
import { adminCopy } from "@/i18n/admin/common";
import type { Locale } from "@/i18n/config";
import { db } from "@/lib/db";
import { isConnected, onlyAdmin } from "./access";
import { historyOf, hostProfiles, PAGE_SIZE, storedSpaces, type StoredSpace } from "./business";
import { SPACE_STATUSES, type SpaceStatus } from "./collections";
import { outstanding, totals, type Entry } from "./ledger";
import { contains, toId } from "./query";
import { PARTNER_STATUSES, type HostProfile, type PartnerStatus } from "./records";

/** Reads stored spaces and partners for the catalog. Nothing here writes. */
export interface PartnerRef { id: string; name: string; status: PartnerStatus }
export interface SpaceView {
  id: string;
  slug: string;
  title: StoredSpace["title"] | null;
  cover: string | null;
  district: string;
  hourlyRate: number | null; // whole tetri
  status: string;
  partner: PartnerRef | null;
}

export type Params = Record<string, string | string[] | undefined>;
/** One parameter of the address, safe to search with. */
export const param = (params: Params, key: string) => [params[key]].flat()[0]?.replaceAll("\0", "").trim().slice(0, 200) ?? "";
export const pageOf = (params: Params) => (/^[1-9]\d{0,6}$/.test(param(params, "page")) ? Number(param(params, "page")) : 1);

const LIST = { projection: { slug: 1, title: 1, district: 1, hourlyRate: 1, status: 1, hostId: 1, "photos.url": 1 } } as const;
/** A space without a status is published, as on the public site. */
export const statusOf = (space: { status?: string | null }) => space.status || "published";

/** Adds partners to spaces: one lookup however many there are. */
async function view(list: StoredSpace[]): Promise<SpaceView[]> {
  const ids = [...new Set(list.map((s) => String(s.hostId)))].flatMap((id) => toId(id) ?? []);
  const partners = ids.length ? await hostProfiles().find({ _id: { $in: ids } }, { projection: { name: 1, status: 1 } }).toArray() : [];
  return list.map((s) => {
    const partner = partners.find((p) => String(p._id) === String(s.hostId));
    return {
      id: String((s as { _id?: unknown })._id),
      slug: s.slug,
      title: s.title ?? null,
      cover: s.photos?.[0]?.url ?? null,
      district: s.district,
      hourlyRate: typeof s.hourlyRate === "number" ? Math.round(s.hourlyRate * 100) : null, // stored in lari, unlike the money of bookings
      status: statusOf(s),
      partner: partner ? { id: String(partner._id), name: partner.name, status: partner.status } : null,
    };
  });
}

export const SPACE_SORTS = ["title", "rate", "status"] as const;
export type SpaceSort = (typeof SPACE_SORTS)[number];

/** One page of spaces, newest first unless sorted. */
export async function listCatalog(params: Params, locale: Locale) {
  await onlyAdmin();
  const [q, status, district, partner] = ["q", "status", "district", "partner"].map((key) => param(params, key));
  const all: Filter<StoredSpace>[] = [];
  if (SPACE_STATUSES.includes(status as SpaceStatus)) all.push({ status: status === "published" ? { $in: [null, "published"] } : status } as Filter<StoredSpace>);
  if (district) all.push({ district });
  if (partner) all.push({ hostId: toId(partner) ?? { $in: [] } } as Filter<StoredSpace>);
  if (q) {
    const has = contains(q);
    const partners = await hostProfiles().distinct("_id", { name: has });
    all.push({ $or: [{ "title.en": has }, { "title.ka": has }, { slug: has }, { id: has }, { hostId: { $in: partners } }] } as Filter<StoredSpace>);
  }
  const filter: Filter<StoredSpace> = all.length ? { $and: all } : {};
  const sort = SPACE_SORTS.find((s) => s === param(params, "sort"));
  const dir = param(params, "dir") === "desc" ? "desc" : "asc";
  const total = await storedSpaces().countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pageOf(params), pages);
  const field = sort && { title: `title.${locale}`, rate: "hourlyRate", status: "status" }[sort];
  const found = await storedSpaces()
    .find(filter, LIST)
    .sort({ ...(field && { [field]: dir === "asc" ? 1 : -1 }), _id: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .toArray();
  return { rows: await view(found), total, page, pages, sort, dir, filtered: all.length > 0 } as const;
}

/** The locations spaces are stored with. */
export async function spaceDistricts(): Promise<string[]> {
  await onlyAdmin();
  return (await storedSpaces().distinct("district")).filter(Boolean);
}

/** One space with all its photos and the fields a published page needs. */
export async function getSpaceView(id: string) {
  await onlyAdmin();
  const _id = toId(id);
  const found = _id && (await storedSpaces().findOne({ _id } as Filter<StoredSpace>));
  return found ? { ...(await view([found]))[0], stored: found } : null;
}

export async function spacesOfPartner(id: string): Promise<SpaceView[]> {
  await onlyAdmin();
  const _id = toId(id);
  return _id ? view(await storedSpaces().find({ hostId: _id } as Filter<StoredSpace>, LIST).sort({ _id: -1 }).toArray()) : [];
}

/** How many bookings each partner or space has had, and the payments for them. null in it: that part isn't connected yet. */
export async function historyPer(by: "hostId" | "spaceId", ids: string[]): Promise<(id: string) => { bookings: number | null; entries: Entry[] | null }> {
  const [history, paid] = await Promise.all([historyOf(by, ids), isConnected("payments")]);
  const owners = Map.groupBy(history ?? [], (b) => b.owner);
  return (id) => {
    const own = owners.get(id) ?? [];
    return { bookings: history && own.length, entries: history && paid ? own.flatMap((b) => b.entries) : null };
  };
}

/** Partners by name, for the space form. shortcut: all of them in one list; make it a search once there are several hundred. */
export async function partnerChoices(locale: Locale) {
  await onlyAdmin();
  const partners = await hostProfiles().find({}, { projection: { name: 1, status: 1 } }).sort({ name: 1 }).toArray();
  return partners.map((p) => ({ id: String(p._id), label: p.status === "active" ? p.name : `${p.name} (${adminCopy[locale].partner[p.status] ?? p.status})` }));
}

export interface PartnerRow extends PartnerRef { contactName?: string; email: string; phone?: string; spaces: number; bookings: number | null; entries: Entry[] | null }

/** One page of partners, newest first. */
export async function listPartners(params: Params) {
  await onlyAdmin();
  const [q, status] = ["q", "status"].map((key) => param(params, key));
  const all: Filter<HostProfile>[] = [];
  if (PARTNER_STATUSES.includes(status as PartnerStatus)) all.push({ status: status as PartnerStatus });
  if (q) {
    const has = contains(q);
    const _id = toId(q);
    all.push({ $or: [...["name", "legalName", "contactName", "email", "phone", "taxId"].map((key) => ({ [key]: has })), ...(_id ? [{ _id }] : [])] });
  }
  const filter: Filter<HostProfile> = all.length ? { $and: all } : {};
  const total = await hostProfiles().countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pageOf(params), pages);
  const found = await hostProfiles()
    .find(filter, { projection: { name: 1, contactName: 1, email: 1, phone: 1, status: 1 } })
    .sort({ _id: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .toArray();
  const [counts, history] = await Promise.all([
    storedSpaces().aggregate<{ _id: unknown; count: number }>([{ $match: { hostId: { $in: found.map((p) => p._id) } } }, { $group: { _id: "$hostId", count: { $sum: 1 } } }]).toArray(),
    historyPer("hostId", found.map((p) => String(p._id))),
  ]);
  const rows: PartnerRow[] = found.map(({ _id, ...p }) => ({ ...p, id: String(_id), spaces: counts.find((c) => String(c._id) === String(_id))?.count ?? 0, ...history(String(_id)) }));
  return { rows, total, page, pages, filtered: all.length > 0 };
}

/** One partner with the login behind it. Bank details leave the database masked: only the last four characters of the account. */
export async function getPartner(id: string) {
  await onlyAdmin();
  const _id = toId(id);
  const found = _id && (await hostProfiles().findOne({ _id }));
  if (!found) return null;
  const { payout, userId, ...partner } = found;
  const user = userId ? await db.collection("user").findOne({ _id: userId }, { projection: { name: 1, email: 1 } }) : null;
  const iban = payout?.iban?.replace(/\s/g, "");
  return {
    ...partner,
    id,
    user: user && { id: String(user._id), name: String(user.name), email: String(user.email) },
    bank: iban ? [payout?.bankName, `•••• ${iban.slice(-4)}`].filter(Boolean).join(", ") : null,
  };
}

export async function partnerName(id: string): Promise<string | null> {
  await onlyAdmin();
  const _id = toId(id);
  return (_id && (await hostProfiles().findOne({ _id }, { projection: { name: 1 } }))?.name) || null;
}

/** What a partner is owed now, ready to read: "—" when nobody recorded any of their shares. */
export function owed(entries: Entry[] | null) {
  if (!entries) return "—";
  const { due, count, unknown } = outstanding(entries, new Date());
  return unknown && unknown === count ? "—" : money(due);
}

/** Lifetime figures of a partner or space, ready to read. A share is "—" when none of the payments has one. */
export function lifetime(entries: Entry[] | null) {
  if (!entries) return { volume: "—", refunded: "—", commission: "—", hostShare: "—", unknown: 0 };
  const sum = totals(entries);
  const share = (amount: number) => (sum.unknownShares && sum.unknownShares === sum.payments ? "—" : money(amount));
  return { volume: money(sum.collected), refunded: money(sum.refunded), commission: share(sum.commission), hostShare: share(sum.hostShare), unknown: sum.unknownShares };
}
