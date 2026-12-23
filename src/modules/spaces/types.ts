import type { LocalizedText } from "@/i18n/config";

export type BookingMode = "instant" | "request";
export type CancellationPolicy = "flexible" | "moderate" | "strict";

export interface Photo {
  url: string;
  alt: LocalizedText;
  width?: number;
  height?: number;
  /** Short room name, only when real caption data exists: read in the photo viewer and by screen readers. */
  caption?: LocalizedText;
  /** CSS object-position for cropped previews (e.g. "50% 30%"); centre when absent. */
  focus?: string;
  /** Author and license, for photos that must be credited (demo listings). */
  credit?: { title: string; author: string; license: string; licenseUrl: string; sourcePage: string };
}

export interface SpacePackage {
  id: string;
  name: LocalizedText;
  hours: number;
  maxPeople: number;
  price: number; // GEL
}

/**
 * Public shape of a listing as the guest-facing pages use it.
 * Fields marked "listings only" are absent on demo listings (`demo` set): no price, host, capacity or booking data is invented.
 */
export interface Space {
  id: string;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  description: LocalizedText;
  type: string; // taxonomy slug
  styles: string[]; // taxonomy slugs
  amenities: string[]; // taxonomy slugs
  district: string; // taxonomy slug
  hostName?: string; // listings only
  photos: Photo[];
  /** Optional photo series for the detail page (falls back to `photos`); cards keep using `photos`. */
  detailPhotos?: Photo[];
  /** Optional backdrop for the detail page's booking section (falls back to one of the listing's photos). */
  bookingPhoto?: Photo;
  /** True when the detail photos are illustrative mock-ups rather than photos of the space. */
  illustrativePhotos?: boolean;
  hourlyRate?: number; // GEL, listings only
  minHours?: number; // listings only
  capacity?: number; // listings only
  areaSqm?: number;
  ceilingM?: number;
  light?: LocalizedText;
  packages?: SpacePackage[];
  houseRules?: LocalizedText[];
  bookingMode?: BookingMode;
  cancellationPolicy?: CancellationPolicy;
  /** Approximate public point; the exact address is only revealed after booking. */
  approxLocation?: { lat: number; lng: number };
  featured?: boolean;
  /** Gallery preview on the detail page: photo indexes for the lead, wide and two small tiles. Default: photos 2–5. */
  gallery?: number[];
  /** Set on illustrative demo listings (src/modules/demo): a real place, never bookable. `place` is its real "City, Country". */
  demo?: { place: string };
}

export interface SpaceFilters {
  style?: string;
  district?: string;
  type?: string;
  guests?: number;
  maxPrice?: number;
  amenities?: string[];
  instantOnly?: boolean;
}
