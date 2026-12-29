import "server-only";
import { ObjectId, type Filter, type Sort } from "mongodb";
import type { LocalizedText } from "@/i18n/config";
import { imageUrl } from "@/lib/cloudinary";
import { db } from "@/lib/db";
import { onlyAdmin } from "@/modules/admin/access";
import { storedSpaces } from "@/modules/admin/business";
import { PAGE_SIZE, type ListQuery } from "@/modules/admin/collections";
import { buildFilter, contains, toId } from "@/modules/admin/query";
import { listSpaces } from "@/modules/spaces/repository";
import { hasImage, shootPhotos, type PhotoStatus, type ShootPhoto } from "./repository";

/** Shoot photos as the admin sees them: with the space, the people and the images of rejected ones. */

interface PhotoSpace { id: string | null; title: LocalizedText }
/** Titles by slug; `id` when the space is stored, so its record can be opened. Demo listings aren't stored. */
export async function spacesOf(slugs: string[]): Promise<Map<string, PhotoSpace>> {
  await onlyAdmin();
  const [stored, listed] = await Promise.all([storedSpaces().find({ slug: { $in: slugs } }, { projection: { slug: 1, title: 1 } }).toArray(), listSpaces()]);
  return new Map<string, PhotoSpace>([
    ...slugs.map((slug) => [slug, { id: null, title: { en: slug, ka: slug } }] as const), // a space that was deleted
    ...listed.filter((s) => slugs.includes(s.slug)).map((s) => [s.slug, { id: null, title: s.title }] as const),
    ...stored.map((s) => [s.slug, { id: String(s._id), title: s.title }] as const),
  ]);
}

async function view(photos: ShootPhoto[]) {
  if (!photos.length) return [];
  const ids = [...new Set(photos.flatMap((p) => [p.userId, p.decidedBy]))].flatMap((id) => toId(id) ?? []);
  const [people, spaces] = await Promise.all([
    db.collection("user").find({ _id: { $in: ids } }, { projection: { name: 1 } }).toArray(),
    spacesOf([...new Set(photos.map((p) => p.slug))]),
  ]);
  const names = new Map(people.map((u) => [String(u._id), String(u.name)]));
  return photos.map((p) => {
    const image = (transform: string) => (hasImage(p) ? imageUrl(p.publicId, p.version, transform) : null);
    return {
      id: p._id.toHexString(),
      status: p.status,
      createdAt: p.createdAt.toISOString(),
      decidedAt: p.decidedAt?.toISOString() ?? null,
      decidedBy: (p.decidedBy && names.get(p.decidedBy)) || null,
      reason: p.reason ?? null,
      user: names.has(p.userId) ? { id: p.userId, name: names.get(p.userId)! } : null, // null: deleted
      space: spaces.get(p.slug)!,
      thumb: image("c_fill,w_132,h_96"),
      preview: image("c_limit,w_1000"),
      large: image("c_limit,w_1600"),
      original: image("c_limit,w_2560"), // the size it is stored in
    };
  });
}
export type ReviewPhoto = Awaited<ReturnType<typeof view>>[number];

async function listPage(filter: Filter<ShootPhoto>, sort: Sort, wanted: number) {
  const total = await shootPhotos().countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(wanted, pages);
  const found = await shootPhotos().find(filter).sort(sort).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).toArray();
  return { rows: await view(found), total, page, pages };
}

/** The photo that is up after this one: the queue runs from the oldest and starts again at its end. */
const waitingAfter = async (_id?: ObjectId) =>
  (_id && (await shootPhotos().findOne({ status: "pending", _id: { $gt: _id } }, { sort: { _id: 1 } }))) ?? shootPhotos().findOne({ status: "pending", ...(_id && { _id: { $ne: _id } }) }, { sort: { _id: 1 } });

/** The waiting photo to look at first, and the title of the one after it. */
export async function firstWaiting() {
  await onlyAdmin();
  const [photo, next] = await view(await shootPhotos().find({ status: "pending" }).sort({ _id: 1 }).limit(2).toArray());
  return photo ? { photo, next: next?.space.title } : null;
}

export async function photoStatus(id: string): Promise<PhotoStatus | undefined> {
  await onlyAdmin();
  const _id = toId(id);
  return (_id && (await shootPhotos().findOne({ _id }, { projection: { status: 1 } })))?.status;
}

/** Photos of spaces and people whose names have this in them. */
async function named(q: string): Promise<Filter<ShootPhoto>> {
  const [has, text] = [contains(q), q.toLowerCase()];
  const [stored, listed, people] = await Promise.all([
    storedSpaces().distinct("slug", { $or: [{ "title.en": has }, { "title.ka": has }] }),
    listSpaces(),
    db.collection("user").distinct("_id", { $or: [{ name: has }, { email: has }] }),
  ]);
  const slugs = [...stored, ...listed.filter((s) => Object.values(s.title).some((t) => t.toLowerCase().includes(text))).map((s) => s.slug)];
  return { $or: [{ slug: { $in: slugs } }, { userId: { $in: people.map(String) } }] };
}

/** One tab of the moderation page and the photo open in it. A photo that has left the waiting list gives way to the next one; in a search, to the first one found. */
export async function reviewQueue(tab: PhotoStatus | "all", wanted: number, id?: string, q?: string) {
  await onlyAdmin();
  const _id = toId(id);
  const only = tab === "all" ? {} : { status: tab };
  const [groups, list, asked] = await Promise.all([
    shootPhotos().aggregate<{ _id: PhotoStatus; count: number }>([{ $group: { _id: "$status", count: { $sum: 1 } } }]).toArray(),
    listPage(q ? { $and: [only, await named(q)] } : only, tab === "pending" ? { _id: 1 } : tab === "all" ? { createdAt: -1, _id: -1 } : { decidedAt: -1, _id: -1 }, wanted),
    _id && shootPhotos().findOne({ _id }),
  ]);
  const chosen = q ? null : asked && (tab === "all" || asked.status === tab) ? asked : asked && tab === "pending" ? await waitingAfter(asked._id) : null;
  const photo = q ? (list.rows.find((p) => p.id === _id?.toHexString()) ?? list.rows.at(0)) : chosen ? (list.rows.find((p) => p.id === chosen._id.toHexString()) ?? (await view([chosen]))[0]) : list.rows.at(0);
  const next = photo && !q && tab === "pending" ? await waitingAfter(new ObjectId(photo.id)) : null;
  return {
    ...list,
    counts: Object.fromEntries(groups.map((g) => [g._id, g.count])) as Partial<Record<PhotoStatus, number>>,
    photo,
    next: next ? (await spacesOf([next.slug])).get(next.slug)?.title : undefined,
  };
}

/** The table of all shoot photos. `userId` in the filters: a user's ID, or a part of a name or email. */
export async function listShootPhotos({ filters: { slug, userId, ...filters }, sort, dir, page }: ListQuery) {
  await onlyAdmin();
  const all: Filter<ShootPhoto>[] = [buildFilter("shootPhotos", { filters }) as Filter<ShootPhoto>];
  if (slug) all.push({ slug });
  if (userId) {
    const has = contains(userId);
    const people = toId(userId) ? [userId.toLowerCase()] : (await db.collection("user").distinct("_id", { $or: [{ name: has }, { email: has }] })).map(String);
    all.push({ userId: { $in: people } });
  }
  const direction = dir === "asc" ? 1 : -1;
  return listPage({ $and: all }, sort === "id" ? { _id: direction } : { [sort]: direction, _id: direction }, page);
}

/** Every space with shoot photos, for the filter. */
export async function spacesWithPhotos() {
  await onlyAdmin();
  return spacesOf(await shootPhotos().distinct("slug"));
}
