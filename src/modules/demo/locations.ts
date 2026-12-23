import "server-only";
import { fmt } from "@/i18n/format";
import en from "@/i18n/dictionaries/en.json";
import ka from "@/i18n/dictionaries/ka.json";
import type { Space } from "@/modules/spaces/types";
import data from "./locations.json";

/**
 * DEMO MODE: 15 real places photographed on Wikimedia Commons (FrameSpot Licensed Gallery Pack; locations.json is the
 * pack's file without the National Botanical Garden of Georgia, removed 2026-12-23) shown as listings for UI work. They live only here, never in MongoDB, and are never bookable:
 * no host, price, capacity or availability. Turn off with DEMO_LISTINGS=off to use the MongoDB listings again.
 */
export { DEMO_LISTINGS } from "./mode";

/**
 * Category, styles and country per place, chosen from what the photographs show. Featured ones open the home page.
 * `preview`: gallery preview photos (lead landscape, wide view, two details), 0-based, avoiding index 0 (the carousel opener) and near-duplicates.
 */
const TAXONOMY: Record<string, { type: string; styles: string[]; country: string; featured?: boolean; preview: number[] }> = {
  ephrussi: { type: "historic-building", styles: ["luxury", "vintage"], country: "france", featured: true, preview: [3, 9, 7, 5] },
  battersea: { type: "industrial-space", styles: ["industrial"], country: "united-kingdom", preview: [7, 9, 3, 4] },
  "casa-loma": { type: "historic-building", styles: ["vintage", "luxury"], country: "canada", preview: [6, 2, 3, 9] },
  "royal-pavilion": { type: "historic-building", styles: ["luxury"], country: "united-kingdom", preview: [9, 5, 7, 3] },
  peabody: { type: "historic-building", styles: ["vintage"], country: "united-states", preview: [3, 9, 6, 2] },
  rose: { type: "historic-building", styles: ["vintage", "luxury"], country: "united-states", preview: [3, 6, 7, 5] },
  portland: { type: "garden", styles: ["botanical", "minimal"], country: "united-states", preview: [4, 1, 7, 3] },
  "kew-palm": { type: "garden", styles: ["botanical"], country: "united-kingdom", preview: [2, 8, 6, 7] },
  "kew-temperate": { type: "garden", styles: ["botanical"], country: "united-kingdom", preview: [6, 2, 1, 7] },
  gardner: { type: "historic-building", styles: ["botanical", "vintage"], country: "united-states", preview: [4, 3, 1, 6] },
  garnier: { type: "historic-building", styles: ["luxury"], country: "france", preview: [3, 5, 1, 8] },
  biltmore: { type: "historic-building", styles: ["vintage", "luxury"], country: "united-states", featured: true, preview: [7, 1, 2, 4] },
  palau: { type: "historic-building", styles: ["luxury"], country: "spain", featured: true, preview: [7, 9, 2, 4] },
  stourhead: { type: "historic-building", styles: ["vintage", "luxury"], country: "united-kingdom", preview: [5, 4, 8, 1] },
  tate: { type: "industrial-space", styles: ["industrial", "minimal"], country: "united-kingdom", preview: [5, 2, 8, 9] },
};

const both = (make: (dict: typeof en) => string) => ({ en: make(en), ka: make(ka as typeof en) });
const typeName = (dict: typeof en, raw: string) => dict.demo.types[raw as keyof typeof dict.demo.types] ?? raw;

export const demoSpaces: Space[] = data.map((l) => {
  const t = TAXONOMY[l.slug];
  if (!t) throw new Error(`demo location "${l.slug}" has no taxonomy entry`);
  const summary = both((d) => fmt(d.demo.summary, { type: typeName(d, l.spaceType), place: l.location }));
  return {
    id: `demo-${l.slug}`,
    slug: l.slug,
    title: { en: l.name, ka: l.name },
    summary,
    description: summary,
    type: t.type,
    styles: t.styles,
    amenities: [],
    district: t.country,
    featured: t.featured,
    gallery: t.preview,
    demo: { place: l.location },
    photos: l.photos.map((p, i) => ({
      url: `/images/demo/${p.file.replace(/^photos\//, "")}`,
      alt: both((d) => fmt(d.demo.photoAlt, { name: l.name, n: i + 1, total: l.photos.length })),
      width: p.width,
      height: p.height,
      credit: { title: p.title.replace(/\.(jpe?g|png|tiff?|webp)$/i, ""), author: p.author, license: p.license, licenseUrl: p.licenseUrl, sourcePage: p.sourcePage },
    })),
  };
});
