import type { LocalizedText } from "@/i18n/config";

export type BookingMode = "instant" | "request";
export type CancellationPolicy = "flexible" | "moderate" | "strict";

export interface Photo {
  url: string;
  alt: LocalizedText;
  width?: number;
  height?: number;
  /** Short room name shown under gallery portraits, only when real caption data exists. */
  caption?: LocalizedText;
}

export interface SpacePackage {
  id: string;
  name: LocalizedText;
  hours: number;
  maxPeople: number;
  price: number; // GEL
}

/** Public shape of a listing as the guest-facing pages use it. */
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
  hostName: string;
  photos: Photo[];
  /** Optional photo series for the detail page (falls back to `photos`); cards keep using `photos`. */
  detailPhotos?: Photo[];
  /** Optional backdrop for the detail page's booking section (falls back to one of the listing's photos). */
  bookingPhoto?: Photo;
  /** True when the detail photos are illustrative mock-ups rather than photos of the space. */
  illustrativePhotos?: boolean;
  hourlyRate: number; // GEL
  minHours: number;
  capacity: number;
  areaSqm: number;
  ceilingM: number;
  light: LocalizedText;
  packages: SpacePackage[];
  houseRules: LocalizedText[];
  bookingMode: BookingMode;
  cancellationPolicy: CancellationPolicy;
  /** Approximate public point; the exact address is only revealed after booking. */
  approxLocation: { lat: number; lng: number };
  featured?: boolean;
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
