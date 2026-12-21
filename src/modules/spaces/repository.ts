import "server-only";
import type { Filter } from "mongodb";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import type { Space, SpaceFilters } from "./types";

/**
 * Data access for spaces (MongoDB collection "spaces"). Pages call only these functions.
 * Results are cached under the "spaces" tag: call updateTag("spaces") after writing a listing.
 */
const spaces = () => db.collection<Space>("spaces");
const PUBLIC = { projection: { _id: 0 } } as const; // ObjectId can't be serialized into the cache

function cached() {
  cacheTag("spaces");
  cacheLife("minutes");
}

export async function listSpaces(filters: SpaceFilters = {}): Promise<Space[]> {
  "use cache";
  cached();
  const query: Filter<Space> = {};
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
  "use cache";
  cached();
  return spaces().find({ featured: true }, PUBLIC).limit(limit).toArray();
}

export async function getSpaceBySlug(slug: string): Promise<Space | null> {
  "use cache";
  cached();
  return spaces().findOne({ slug }, PUBLIC);
}

export async function listSpaceSlugs(): Promise<string[]> {
  "use cache";
  cached();
  return spaces().distinct("slug");
}
