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
 * `preview`: the four portrait gallery photos, 0-based, avoiding index 0 (the carousel opener) and near-duplicates.
 * `focus`: what to keep when a photo is cropped (CSS object-position), by photo index: the wide carousel cuts height, the portrait tiles cut width.
 */
const TAXONOMY: Record<string, { type: string; styles: string[]; country: string; featured?: boolean; preview: number[]; focus: Record<number, string> }> = {
  ephrussi: { type: "historic-building", styles: ["luxury", "vintage"], country: "france", featured: true, preview: [3, 9, 7, 2], focus: { 0: "50% 70%", 2: "60% 50%", 5: "50% 80%" } },
  battersea: { type: "industrial-space", styles: ["industrial"], country: "united-kingdom", preview: [7, 9, 3, 4], focus: { 0: "50% 60%", 3: "50% 25%" } },
  "casa-loma": { type: "historic-building", styles: ["vintage", "luxury"], country: "canada", preview: [6, 2, 3, 9], focus: { 0: "50% 75%", 6: "65% 50%", 9: "65% 50%" } },
  "royal-pavilion": { type: "historic-building", styles: ["luxury"], country: "united-kingdom", preview: [9, 5, 7, 3], focus: { 0: "50% 60%", 3: "60% 50%", 7: "50% 35%", 8: "50% 35%", 9: "50% 80%" } },
  peabody: { type: "historic-building", styles: ["vintage"], country: "united-states", preview: [3, 9, 6, 2], focus: { 2: "50% 80%" } },
  rose: { type: "historic-building", styles: ["vintage", "luxury"], country: "united-states", preview: [3, 6, 7, 5], focus: { 0: "50% 75%", 5: "50% 75%", 7: "25% 50%" } },
  portland: { type: "garden", styles: ["botanical", "minimal"], country: "united-states", preview: [4, 1, 7, 3], focus: { 1: "80% 50%", 8: "50% 25%" } },
  "kew-palm": { type: "garden", styles: ["botanical"], country: "united-kingdom", preview: [2, 8, 4, 7], focus: { 0: "50% 85%", 3: "50% 35%", 4: "50% 30%", 6: "50% 25%", 7: "50% 30%" } },
  "kew-temperate": { type: "garden", styles: ["botanical"], country: "united-kingdom", preview: [6, 2, 1, 7], focus: { 0: "50% 75%", 6: "50% 75%" } },
  gardner: { type: "historic-building", styles: ["botanical", "vintage"], country: "united-states", preview: [4, 3, 1, 6], focus: { 1: "50% 60%", 3: "5% 50%" } },
  garnier: { type: "historic-building", styles: ["luxury"], country: "france", preview: [3, 5, 1, 7], focus: { 0: "50% 65%", 8: "50% 70%" } },
  biltmore: { type: "historic-building", styles: ["vintage", "luxury"], country: "united-states", featured: true, preview: [7, 1, 2, 4], focus: { 0: "50% 65%", 3: "50% 80%", 4: "50% 35%", 5: "50% 55%", 7: "30% 50%" } },
  palau: { type: "historic-building", styles: ["luxury"], country: "spain", featured: true, preview: [7, 9, 2, 4], focus: { 0: "50% 40%", 1: "50% 38%", 2: "50% 15%", 5: "50% 38%", 6: "50% 30%", 7: "75% 50%", 8: "50% 40%" } },
  stourhead: { type: "historic-building", styles: ["vintage", "luxury"], country: "united-kingdom", preview: [5, 4, 8, 1], focus: { 0: "50% 60%", 4: "50% 85%", 5: "60% 50%", 7: "50% 35%" } },
  tate: { type: "industrial-space", styles: ["industrial", "minimal"], country: "united-kingdom", preview: [5, 2, 8, 9], focus: { 0: "50% 65%", 1: "50% 33%", 2: "60% 50%", 3: "50% 62%", 6: "50% 65%", 8: "50% 25%" } },
};

/** Where each place really stands, looked up 2027-01-02 in Wikidata and Wikipedia (item in the comment). */
const POINTS: Record<string, [lat: number, lng: number]> = {
  ephrussi: [43.69667, 7.32847], // Q2452513
  battersea: [51.48167, -0.14472], // Q810953
  "casa-loma": [43.6781, -79.4095], // Q1046446
  "royal-pavilion": [50.82306, -0.1375], // Q62364
  peabody: [39.29736, -76.615], // Q5543273
  rose: [40.75306, -73.98194], // Q7013887
  portland: [45.51872, -122.708], // Q2195976
  "kew-palm": [51.47917, -0.29278], // Q17528039
  "kew-temperate": [51.4746, -0.29548], // Q7698324
  gardner: [42.33818, -71.09912], // Q49135
  garnier: [48.87194, 2.33167], // Q187840
  biltmore: [35.54, -82.55194], // Q585521
  palau: [41.38767, 2.17528], // Q327940
  stourhead: [51.108, -2.3191], // Q301338
  tate: [51.5078, -0.0994], // Q193375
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
    approxLocation: POINTS[l.slug] && { lat: POINTS[l.slug][0], lng: POINTS[l.slug][1] },
    photos: l.photos.map((p, i) => ({
      url: `/images/demo/${p.file.replace(/^photos\//, "")}`,
      alt: both((d) => fmt(d.demo.photoAlt, { name: l.name, n: i + 1, total: l.photos.length })),
      width: p.width,
      height: p.height,
      focus: t.focus[i],
      credit: { title: p.title.replace(/\.(jpe?g|png|tiff?|webp)$/i, ""), author: p.author, license: p.license, licenseUrl: p.licenseUrl, sourcePage: p.sourcePage },
    })),
  };
});
