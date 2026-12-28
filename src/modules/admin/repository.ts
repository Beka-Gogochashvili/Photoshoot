import "server-only";
import { ObjectId, type Document } from "mongodb";
import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { COLLECTIONS, collectionNames, fieldsOf, PAGE_SIZE, type Collection, type CollectionName, type CollectionStats, type Field, type ListQuery, type Row, type RowPage } from "./collections";
import { buildFilter, toId } from "./query";

const WEEK = 7 * 24 * 3_600_000;

/** Every read checks the role itself: a page that forgets to can't leak data. */
async function onlyAdmin() {
  if (!(await getAdmin())) notFound();
}

/** What a row may show. Secrets are left out here, and asked for by name nowhere, so the database never sends them. */
const readable = (name: CollectionName) => fieldsOf(name).filter((f) => f.kind !== "secret" && f.kind !== "image");
const projection = (fields: readonly Field[]) => Object.fromEntries(fields.map((f) => [f.name, 1]));

function cell({ kind }: Field, value: unknown): Row[string] {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (kind === "json") return JSON.stringify(value, null, 2);
  if (kind === "tags" && Array.isArray(value)) return value.join(", ");
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? value : String(value); // an ObjectId
}

const toRow = (fields: readonly Field[], document: Document): Row => ({
  ...Object.fromEntries(fields.map((f) => [f.name, cell(f, document[f.name])])),
  id: String(document._id),
});

async function statsOf(name: CollectionName): Promise<CollectionStats> {
  const { created, breakdown }: Collection = COLLECTIONS[name];
  const collection = db.collection(name);
  const [count, newThisWeek, newest, bytes, groups] = await Promise.all([
    collection.countDocuments(),
    created ? collection.countDocuments({ [created]: { $gte: new Date(Date.now() - WEEK) } }) : null,
    collection.findOne({}, { sort: { _id: -1 }, projection: { _id: 1 } }),
    collection.aggregate([{ $collStats: { storageStats: {} } }, { $project: { size: "$storageStats.size" } }]).next().then((s) => Number(s?.size ?? 0), () => null),
    breakdown
      ? collection.aggregate([{ $match: { [breakdown]: { $ne: null } } }, { $group: { _id: `$${breakdown}`, count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }, { $limit: 5 }]).toArray()
      : [],
  ]);
  return {
    name,
    count,
    newThisWeek,
    latest: newest?._id instanceof ObjectId ? newest._id.getTimestamp().toISOString() : null,
    bytes: count ? bytes : 0, // $collStats refuses a collection that doesn't exist yet
    breakdown: groups.map((g) => ({ value: String(g._id), count: g.count })),
  };
}

export async function collectionStats(): Promise<CollectionStats[]> {
  await onlyAdmin();
  return Promise.all(collectionNames.map(statsOf));
}

/** shortcut: "contains" filters and most sorts read the whole collection; add indexes once one has many thousands of documents. */
export async function listRows(name: CollectionName, query: ListQuery): Promise<RowPage> {
  await onlyAdmin();
  const collection = db.collection(name);
  const filter = buildFilter(name, query);
  const total = await collection.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const direction = query.dir === "asc" ? 1 : -1;
  const fields = readable(name).filter((f) => f.list);
  const documents = await collection
    .find(filter, { projection: projection(fields) })
    .sort(query.sort === "id" ? { _id: direction } : { [query.sort]: direction, _id: direction }) // _id keeps equal values in one order across pages
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .toArray();
  return { rows: documents.map((d) => toRow(fields, d)), total, page, pages };
}

export async function getRow(name: CollectionName, id: string): Promise<Row | null> {
  await onlyAdmin();
  const _id = toId(id);
  const fields = readable(name);
  const document = _id && (await db.collection(name).findOne({ _id }, { projection: projection(fields) }));
  return document ? toRow(fields, document) : null;
}
