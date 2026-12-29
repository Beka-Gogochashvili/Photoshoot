import "server-only";
import type { Filter } from "mongodb";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { DEMO_LISTINGS, demoSpaces } from "@/modules/demo/locations";
import { countries, districts, spaceTypes, styles, type Term } from "@/modules/taxonomy/data";
import type { Space, SpaceFilters } from "./types";

/**
 * Data access for spaces. Pages call only these functions.
 * Demo mode (default, see src/modules/demo): the illustrative demo listings, filtered in memory; MongoDB is not touched.
 * Otherwise MongoDB collection "spaces", cached under the "spaces" tag: call updateTag("spaces") after writing a listing.
 */
const spaces = () => db.collection<Space>("spaces");
const PUBLIC = { projection: { _id: 0, hostId: 0, status: 0 } } as const; // ObjectId can't be serialized into the cache; the partner and the status are the admin's
/** Visitors see published spaces only. One without a status is published: that is how every listing was before there were statuses. */
const PUBLISHED = { status: { $in: [null, "published"] } } as unknown as Filter<Space>;

function cached() {
  cacheTag("spaces");
  cacheLife("minutes");
}

/** The same filters as the MongoDB query below, for the in-memory demo listings. */
function matches(s: Space, f: SpaceFilters) {
  if (f.style && !s.styles.includes(f.style)) return false;
  if (f.district && s.district !== f.district) return false;
  if (f.type && s.type !== f.type) return false;
  if (f.guests && !(s.capacity && s.capacity >= f.guests)) return false;
  if (f.maxPrice && !(s.hourlyRate && s.hourlyRate <= f.maxPrice)) return false;
  if (f.instantOnly && s.bookingMode !== "instant") return false;
  if (f.amenities?.length && !f.amenities.every((a) => s.amenities.includes(a))) return false;
  return true;
}

export async function listSpaces(filters: SpaceFilters = {}): Promise<Space[]> {
  return DEMO_LISTINGS ? demoSpaces.filter((s) => matches(s, filters)) : listStoredSpaces(filters);
}

async function listStoredSpaces(filters: SpaceFilters): Promise<Space[]> {
  "use cache";
  cached();
  const query: Filter<Space> = { ...PUBLISHED };
  if (filters.style) query.styles = filters.style;
  if (filters.district) query.district = filters.district;
  if (filters.type) query.type = filters.type;
  if (filters.guests) query.capacity = { $gte: filters.guests };
  if (filters.maxPrice) query.hourlyRate = { $lte: filters.maxPrice };
  if (filters.instantOnly) query.bookingMode = "instant";
  if (filters.amenities?.length) query.amenities = { $all: filters.amenities };
  return spaces().find(query, PUBLIC).toArray();
}

export async function listFeaturedSpaces(limit = 4): Promise<Space[]> {
  return DEMO_LISTINGS ? demoSpaces.filter((s) => s.featured).slice(0, limit) : listStoredFeatured(limit);
}

async function listStoredFeatured(limit: number): Promise<Space[]> {
  "use cache";
  cached();
  return spaces().find({ featured: true, ...PUBLISHED }, PUBLIC).limit(limit).toArray();
}

export async function getSpaceBySlug(slug: string): Promise<Space | null> {
  return DEMO_LISTINGS ? (demoSpaces.find((s) => s.slug === slug) ?? null) : getStoredSpace(slug);
}

async function getStoredSpace(slug: string): Promise<Space | null> {
  "use cache";
  cached();
  return spaces().findOne({ slug, ...PUBLISHED }, PUBLIC);
}

export async function listSpaceSlugs(): Promise<string[]> {
  return DEMO_LISTINGS ? demoSpaces.map((s) => s.slug) : listStoredSlugs();
}

async function listStoredSlugs(): Promise<string[]> {
  "use cache";
  cached();
  return spaces().distinct("slug", PUBLISHED);
}

/**
 * Choices for the type, style and location filters (hero search and /spaces).
 * Demo mode: only terms the demo listings use, with countries as locations. Otherwise the full taxonomy and Tbilisi districts.
 */
export function filterOptions(): { types: Term[]; styles: Term[]; locations: Term[]; demo: boolean } {
  if (!DEMO_LISTINGS) return { types: spaceTypes, styles, locations: districts, demo: false };
  const used = (terms: Term[], values: string[]) => terms.filter((t) => values.includes(t.slug));
  return {
    types: used(spaceTypes, demoSpaces.map((s) => s.type)),
    styles: used(styles, demoSpaces.flatMap((s) => s.styles)),
    locations: used(countries, demoSpaces.map((s) => s.district)),
    demo: true,
  };
}
