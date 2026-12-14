import "server-only";
import { sampleSpaces } from "./sample-data";
import type { Space, SpaceFilters } from "./types";

/**
 * Data access for spaces. Pages call only these functions, so swapping the sample
 * data for MongoDB (Phase 2) changes this file and nothing else.
 */
export async function listSpaces(filters: SpaceFilters = {}): Promise<Space[]> {
  return sampleSpaces.filter((space) => {
    if (filters.style && !space.styles.includes(filters.style)) return false;
    if (filters.district && space.district !== filters.district) return false;
    if (filters.type && space.type !== filters.type) return false;
    if (filters.guests && space.capacity < filters.guests) return false;
    if (filters.maxPrice && space.hourlyRate > filters.maxPrice) return false;
    if (filters.instantOnly && space.bookingMode !== "instant") return false;
    if (filters.amenities?.length && !filters.amenities.every((a) => space.amenities.includes(a))) return false;
    return true;
  });
}

export async function listFeaturedSpaces(limit = 4): Promise<Space[]> {
  return sampleSpaces.filter((space) => space.featured).slice(0, limit);
}

export async function getSpaceBySlug(slug: string): Promise<Space | null> {
  return sampleSpaces.find((space) => space.slug === slug) ?? null;
}

export async function listSpaceSlugs(): Promise<string[]> {
  return sampleSpaces.map((space) => space.slug);
}
