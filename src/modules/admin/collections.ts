/**
 * Every MongoDB collection the admin panel manages, and what may be seen, filtered and written in each.
 * Plain data without imports, so the server code, the pages and the tests share it.
 */

export type FieldKind =
  | "text"
  | "email"
  | "longText"
  | "select"
  | "boolean"
  | "number"
  | "date"
  | "tags" // string[]; typed comma-separated
  | "json" // nested data; typed as JSON
  | "secret" // write-only: never read back, not even masked
  | "image"; // a file, on create only

export interface Field {
  name: string;
  kind: FieldKind;
  options?: readonly string[]; // for "select"
  list?: boolean; // a column of the table
  filter?: boolean; // text: contains; select/boolean: equals; tags: has; date and number: a range
  create?: boolean; // in the create form
  edit?: boolean; // in the edit form
  required?: boolean;
  objectId?: boolean; // text that is stored as an ObjectId
}

export interface Collection {
  fields: readonly Field[]; // `id` is implicit: every row has it
  breakdown?: string; // the field the dashboard counts by value
  created?: string; // the date field for "new this week"; without it that figure is not shown
}

/** Only published spaces are public. A stored space without a status is published: that is how every listing was before there were statuses. */
export const SPACE_STATUSES = ["draft", "pending_review", "published", "suspended", "archived"] as const;
export type SpaceStatus = (typeof SPACE_STATUSES)[number];

const created: Field = { name: "createdAt", kind: "date", list: true, filter: true };
const updated: Field = { name: "updatedAt", kind: "date" };
const both = { create: true, edit: true } as const;

export const COLLECTIONS = {
  user: {
    breakdown: "role",
    created: "createdAt",
    fields: [
      { name: "name", kind: "text", list: true, filter: true, required: true, ...both },
      { name: "email", kind: "email", list: true, filter: true, required: true, ...both },
      { name: "role", kind: "select", options: ["guest", "host", "admin"], list: true, filter: true, required: true, ...both },
      { name: "emailVerified", kind: "boolean", list: true, filter: true, ...both },
      { name: "image", kind: "text", ...both },
      { name: "password", kind: "secret", create: true }, // makes a "credential" account too; without it the person can't sign in by email
      created,
      updated,
    ],
  },
  session: {
    created: "createdAt",
    fields: [
      // The token is a login key, so it is not a field here. Only signing in makes a session.
      { name: "userId", kind: "text", objectId: true, list: true, filter: true },
      { name: "ipAddress", kind: "text", list: true, filter: true },
      { name: "userAgent", kind: "text", list: true, filter: true },
      { name: "expiresAt", kind: "date", list: true, filter: true },
      created,
      updated,
    ],
  },
  account: {
    breakdown: "providerId",
    created: "createdAt",
    fields: [
      // OAuth tokens are not fields here. Only password ("credential") accounts can be created or edited: Google accounts come from Google.
      { name: "userId", kind: "text", objectId: true, list: true, filter: true, create: true, required: true },
      { name: "providerId", kind: "select", options: ["credential", "google"], list: true, filter: true },
      { name: "accountId", kind: "text", list: true, filter: true },
      { name: "scope", kind: "text" },
      { name: "password", kind: "secret", required: true, ...both },
      { name: "accessTokenExpiresAt", kind: "date" },
      created,
      updated,
    ],
  },
  verification: {
    created: "createdAt",
    fields: [
      // Only the sign-in system makes these. The identifier can hold a working token, so it is masked (maskIdentifier).
      { name: "identifier", kind: "text", list: true, filter: true },
      { name: "value", kind: "secret" },
      { name: "expiresAt", kind: "date", list: true, filter: true },
      created,
      updated,
    ],
  },
  shootPhotos: {
    breakdown: "status",
    created: "createdAt",
    fields: [
      { name: "image", kind: "image", create: true, required: true },
      { name: "slug", kind: "text", list: true, filter: true, required: true, ...both },
      { name: "userId", kind: "text", list: true, filter: true, create: true, required: true }, // a string here, unlike in session and account
      { name: "status", kind: "select", options: ["pending", "approved", "rejected"], list: true, filter: true, required: true, edit: true },
      { name: "publicId", kind: "text" },
      { name: "version", kind: "number" },
      { name: "decidedAt", kind: "date" },
      { name: "reason", kind: "text" },
      created,
    ],
  },
  spaces: {
    breakdown: "status",
    fields: [
      { name: "status", kind: "select", options: SPACE_STATUSES, list: true, filter: true, required: true, ...both },
      { name: "hostId", kind: "text", objectId: true, list: true, filter: true, ...both }, // hostProfiles
      { name: "slug", kind: "text", list: true, filter: true, required: true, ...both },
      { name: "title", kind: "json", list: true, filter: true, required: true, ...both }, // LocalizedText, as are summary, description and light; the filter looks in both languages
      { name: "summary", kind: "json", required: true, ...both },
      { name: "description", kind: "json", required: true, ...both },
      { name: "type", kind: "text", list: true, filter: true, required: true, ...both },
      { name: "styles", kind: "tags", filter: true, ...both },
      { name: "amenities", kind: "tags", filter: true, ...both },
      { name: "district", kind: "text", list: true, filter: true, required: true, ...both },
      { name: "hostName", kind: "text", filter: true, ...both },
      { name: "hourlyRate", kind: "number", list: true, filter: true, ...both },
      { name: "minHours", kind: "number", ...both },
      { name: "capacity", kind: "number", list: true, filter: true, ...both },
      { name: "areaSqm", kind: "number", ...both },
      { name: "ceilingM", kind: "number", ...both },
      { name: "bookingMode", kind: "select", options: ["instant", "request"], filter: true, ...both },
      { name: "cancellationPolicy", kind: "select", options: ["flexible", "moderate", "strict"], filter: true, ...both },
      { name: "featured", kind: "boolean", list: true, filter: true, ...both },
      { name: "photos", kind: "json", required: true, ...both }, // Photo[]
      { name: "light", kind: "json", ...both },
      { name: "packages", kind: "json", ...both }, // SpacePackage[]
      { name: "houseRules", kind: "json", ...both }, // LocalizedText[]
      { name: "approxLocation", kind: "json", ...both }, // { lat, lng }
    ],
  },
} as const satisfies Record<string, Collection>;

export type CollectionName = keyof typeof COLLECTIONS;
export const collectionNames = Object.keys(COLLECTIONS) as CollectionName[];
export const isCollection = (name: string): name is CollectionName => Object.hasOwn(COLLECTIONS, name);
export const fieldsOf = (name: CollectionName): readonly Field[] => COLLECTIONS[name].fields;

/** A document as the pages get it: dates as ISO strings, tags joined with ", ", json as indented JSON text. Missing values are null. Never has secrets. */
export type Row = { id: string } & Record<string, string | number | boolean | null>;

export type AdminError =
  | "failed"
  | "required"
  | "invalid"
  | "exists" // a unique value is taken (email, slug, or a second password account)
  | "noUser" // userId names nobody
  | "noSpace"
  | "noPartner" // hostId names no partner
  | "hasBookings" // a space with bookings is archived, not deleted
  | "self" // an admin can't delete their own user or drop their own admin role
  | "weak" // password not 8 to 128 characters
  | "readOnly" // Google accounts; photos whose image is gone
  | "size"
  | "type";
/** Returned to the form. `field` is where the error belongs; `values` is what was typed, without secrets and files. `missing`: what a space needs before it can be published. */
export type SaveState = { error: AdminError | "incomplete"; field?: string; missing?: string[]; values: Record<string, string> } | undefined;

/** URL parameters of a table: a filter uses its field's name; ranges use `<name>_from` / `<name>_to` (both days included). Plus sort, dir and page. */
export interface ListQuery {
  filters: Record<string, string>; // only valid, non-empty ones, keyed by URL parameter
  sort: string; // "id" or a listed field that is not json
  dir: "asc" | "desc";
  page: number; // from 1
}
export const PAGE_SIZE = 25;
export interface RowPage { rows: Row[]; total: number; page: number; pages: number }

export interface CollectionStats {
  name: CollectionName;
  count: number;
  newThisWeek: number | null; // null: the collection has no creation date
  latest: string | null; // ISO date of the newest document, from its ObjectId
  bytes: number | null; // data size; null when the database won't tell
  breakdown: { value: string; count: number }[]; // most common first, at most 5
}
