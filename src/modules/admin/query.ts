import { ObjectId, type Document, type Filter } from "mongodb";
import { fieldsOf, type AdminError, type CollectionName, type Field, type ListQuery } from "./collections";

/**
 * Turns what the browser sent (URL parameters, form fields) into safe MongoDB filters and documents.
 * Pure, so the tests can run it. Keys always come from collections.ts and never from the client: no operator can get in.
 */
const HOUR = 3_600_000;
const MAX = { filter: 200, text: 2000, tags: 50, tag: 100, json: 100_000, list: 100 } as const;

/** The ObjectId written in a string, or null. */
export const toId = (text: unknown) => (typeof text === "string" && /^[0-9a-f]{24}$/i.test(text) ? new ObjectId(text) : null);

/** "YYYY-MM-DDTHH:mm" in Tbilisi (UTC+4, no summer time), or null. */
function tbilisiTime(text: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(text)) return null;
  const date = new Date(`${text}:00Z`);
  // 30 February would roll over to March: a real date reads back the same.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text) ? new Date(date.getTime() - 4 * HOUR) : null;
}
const dayStart = (day: string) => tbilisiTime(`${day}T00:00`);

// No sign, exponent, hex, NaN or Infinity: every number typed in the panel is a plain amount.
const toNumber = (text: string) => (/^\d{1,9}(\.\d{1,6})?$/.test(text) ? Number(text) : null);

const toTags = (text: string) => [...new Set(text.split(",").map((tag) => tag.trim()).filter(Boolean))];

const isRange = (field: Field) => field.kind === "date" || field.kind === "number";

function filterable(field: Field, value: string) {
  switch (field.kind) {
    case "select": return Boolean(field.options?.includes(value));
    case "boolean": return value === "true" || value === "false";
    case "number": return toNumber(value) !== null;
    case "date": return dayStart(value) !== null;
    case "tags": return toTags(value).length > 0;
    default: return true;
  }
}

export function parseListQuery(name: CollectionName, searchParams: Record<string, string | string[] | undefined>): ListQuery {
  const param = (key: string) => [searchParams[key]].flat()[0]?.replaceAll("\0", "").trim().slice(0, MAX.filter) ?? "";
  const fields = fieldsOf(name);
  const filters: ListQuery["filters"] = {};
  for (const field of fields.filter((f) => f.filter)) {
    for (const key of isRange(field) ? [`${field.name}_from`, `${field.name}_to`] : [field.name]) {
      const value = param(key);
      if (value && filterable(field, value)) filters[key] = value;
    }
  }
  const sort = param("sort");
  const page = param("page");
  return {
    filters,
    sort: fields.some((f) => f.list && f.kind !== "json" && f.name === sort) ? sort : "id",
    dir: param("dir") === "asc" ? "asc" : "desc",
    page: /^[1-9]\d{0,6}$/.test(page) ? Number(page) : 1,
  };
}

/** Finds the text anywhere, whatever the case. The text is never read as a pattern. */
export const contains = (text: string) => ({ $regex: text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" });

function condition({ name, kind, objectId }: Field, value: string): Filter<Document> {
  if (objectId) {
    const id = toId(value);
    return id ? { [name]: id } : { _id: { $in: [] } }; // a mistyped id finds nothing, not everything
  }
  switch (kind) {
    case "select": return { [name]: value };
    case "boolean": return { [name]: value === "true" ? true : { $ne: true } }; // a missing field counts as false
    case "tags": return { [name]: { $all: toTags(value) } };
    case "json": return { $or: [{ [`${name}.en`]: contains(value) }, { [`${name}.ka`]: contains(value) }] };
    default: return { [name]: contains(value) };
  }
}

export function buildFilter(name: CollectionName, { filters }: Pick<ListQuery, "filters">): Filter<Document> {
  const all: Filter<Document>[] = [];
  for (const field of fieldsOf(name).filter((f) => f.filter)) {
    if (!isRange(field)) {
      if (filters[field.name]) all.push(condition(field, filters[field.name]));
      continue;
    }
    const [from, to] = [filters[`${field.name}_from`], filters[`${field.name}_to`]];
    if (field.kind === "number") {
      if (from) all.push({ [field.name]: { $gte: toNumber(from) } });
      if (to) all.push({ [field.name]: { $lte: toNumber(to) } });
    } else {
      const [start, end] = [from && dayStart(from), to && dayStart(to)];
      if (start) all.push({ [field.name]: { $gte: start } });
      if (end) all.push({ [field.name]: { $lt: new Date(end.getTime() + 24 * HOUR) } }); // the last day is included
    }
  }
  return all.length ? { $and: all } : {};
}

/** Checks a value from JSON. Returns a clean copy, or undefined when its shape is wrong. */
type Shape = (value: unknown) => unknown;

const anyText: Shape = (v) => (typeof v === "string" && v.length <= 10_000 ? v : undefined);
const text: Shape = (v) => (typeof v === "string" && v.trim() ? anyText(v) : undefined);
const link: Shape = (v) => (typeof v === "string" && /^https?:\/\/\S+$/.test(v) && URL.canParse(v) ? v : undefined);
const imageAddress: Shape = (v) => {
  if (typeof v !== "string" || v.length > MAX.text) return undefined;
  return /^\/(?![/\\])[^\s\\]*$/.test(v) || (/^https:\/\/\S+$/.test(v) && URL.canParse(v)) ? v : undefined; // "//host" is another site
};
// next/image throws on a query string and on hosts missing from images.remotePatterns, which is empty: a bad photo would break every page that shows it.
const photoPath: Shape = (v) => (typeof v === "string" && v.startsWith("/") && !/[?#]/.test(v) ? imageAddress(v) : undefined);
const between = (min: number, max: number): Shape => (v) => (typeof v === "number" && v >= min && v <= max ? v : undefined);
const amount = between(0, 1e9);
const size: Shape = (v) => (Number.isInteger(v) ? between(1, 100_000)(v) : undefined);

const list = (item: Shape, min = 0): Shape => (v) => {
  if (!Array.isArray(v) || v.length < min || v.length > MAX.list) return undefined;
  const items = v.map(item);
  return items.includes(undefined) ? undefined : items;
};

/** Refuses unknown keys: dropping them silently would lose what was typed, and storing them could break a page. */
const object = (required: Record<string, Shape>, optional: Record<string, Shape> = {}): Shape => (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  if (Object.keys(required).some((key) => !Object.hasOwn(v, key))) return undefined;
  const shapes = new Map(Object.entries({ ...required, ...optional }));
  const copy: Document = {};
  for (const [key, value] of Object.entries(v)) {
    const checked = shapes.get(key)?.(value);
    if (checked === undefined) return undefined;
    copy[key] = checked;
  }
  return copy;
};

// The shapes in src/modules/spaces/types.ts: the public pages trust them.
const localized = object({ en: text, ka: text });
const photo = object(
  { url: photoPath, alt: object({ en: anyText, ka: anyText }) },
  { width: size, height: size, caption: localized, focus: text, credit: object({ title: text, author: text, license: text, licenseUrl: link, sourcePage: link }) },
);
const JSON_SHAPES: Record<string, Shape> = {
  title: localized,
  summary: localized,
  description: localized,
  light: localized,
  photos: list(photo, 1), // cards and the detail page open with the first photo
  packages: list(object({ id: text, name: localized, hours: amount, maxPeople: amount, price: amount })),
  houseRules: list(localized),
  approxLocation: object({ lat: between(-90, 90), lng: between(-180, 180) }),
};

function parseJson(field: string, typed: string) {
  if (typed.length > MAX.json) return undefined;
  try {
    return JSON_SHAPES[field]?.(JSON.parse(typed));
  } catch {
    return undefined;
  }
}

// Better Auth's own rule for sign-in: a looser one would let an admin make a user who can't sign in.
export const EMAIL = /^(?!\.)(?!.*\.\.)([a-z0-9_'+\-.]*)[a-z0-9_+-]@([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/;

/** The typed value to store, or undefined when it is not valid. */
function parseValue(name: CollectionName, field: Field, typed: string): unknown {
  if (field.kind === "json") return parseJson(field.name, typed);
  if (typed.length > MAX.text) return undefined;
  if (field.objectId) return toId(typed) ?? undefined;
  if (name === "user" && field.name === "image") return imageAddress(typed);
  if (name === "spaces" && field.name === "slug") return /^(?=.{1,100}$)[a-z0-9]+(-[a-z0-9]+)*$/.test(typed) ? typed : undefined;
  switch (field.kind) {
    case "email": return typed.length <= 254 && EMAIL.test(typed.toLowerCase()) ? typed.toLowerCase() : undefined;
    case "select": return field.options?.includes(typed) ? typed : undefined;
    case "number": {
      const number = toNumber(typed) ?? undefined;
      return field.name === "minHours" || field.name === "capacity" ? size(number) : number; // whole hours and people, at least 1
    }
    case "tags": {
      const tags = toTags(typed);
      return tags.length <= MAX.tags && tags.every((tag) => tag.length <= MAX.tag) ? tags : undefined;
    }
    default: return typed;
  }
}

export type FormMode = "create" | "edit";
/** `set`: the values to store. `unset`: optional fields that were left empty. */
export type ParsedForm = { set: Document; unset: string[] } | { error: AdminError; field: string };

const inForm = (name: CollectionName, mode: FormMode) => fieldsOf(name).filter((f) => f[mode] && f.kind !== "image");

/** Checks a create or edit form. Files are not looked at here: the action checks them. */
export function parseForm(name: CollectionName, mode: FormMode, form: FormData): ParsedForm {
  const set: Document = {};
  const unset: string[] = [];
  for (const field of inForm(name, mode)) {
    const raw = form.get(field.name) ?? "";
    if (typeof raw !== "string") return { error: "invalid", field: field.name };
    const typed = field.kind === "secret" ? raw : raw.trim(); // spaces can be part of a password
    if (field.kind === "boolean") {
      if (!["", "true", "false"].includes(typed)) return { error: "invalid", field: field.name };
      set[field.name] = typed === "true";
    } else if (!typed && field.required) {
      return { error: "required", field: field.name };
    } else if (!typed && field.kind === "tags") {
      set[field.name] = []; // the pages always expect a list
    } else if (!typed) {
      unset.push(field.name);
    } else if (field.name === "password" && (typed.length < 8 || typed.length > 128)) {
      return { error: "weak", field: field.name };
    } else {
      const value = parseValue(name, field, typed);
      if (value === undefined) return { error: "invalid", field: field.name };
      set[field.name] = value;
    }
  }
  return { set, unset };
}

/** What was typed, to fill the form again after an error. Never passwords or other secrets. */
export function typedValues(name: CollectionName, mode: FormMode, form: FormData) {
  const values: Record<string, string> = {};
  for (const { name: key, kind } of inForm(name, mode)) {
    const raw = form.get(key);
    if (kind !== "secret" && typeof raw === "string") values[key] = raw;
  }
  return values;
}
