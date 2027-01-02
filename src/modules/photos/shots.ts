import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { fmt } from "@/i18n/format";
import { imageUrl } from "@/lib/cloudinary";
import type { LocalizedText } from "@/i18n/config";
import type { I18n } from "@/lib/locale";
import frames from "@/modules/demo/frames.json";
import { DEMO_LISTINGS } from "@/modules/demo/mode";
import { listSpaces } from "@/modules/spaces/repository";
import type { Photo, Space } from "@/modules/spaces/types";
import { term } from "@/modules/taxonomy/data";
import { SHOTS_TAG, shootPhotos } from "./repository";

/** An entry of demo/frames.json: a photo of a demo place (`photo`, counted from 1) or a stock photograph (`image`). */
interface Frame {
  slug: string;
  category: ShotCategory;
  /** The shape of its tile in the gallery. */
  ratio: number;
  /** Its place on the home page. */
  home?: number;
  photo?: number;
  image?: string;
  alt?: LocalizedText;
  focus?: string;
  credit?: ShotPhoto["credit"];
}

/** The order of the gallery's filters. */
export const SHOT_CATEGORIES = ["portrait", "wedding", "fashion", "commercial", "video", "architecture"] as const;
export type ShotCategory = (typeof SHOT_CATEGORIES)[number];

interface ShotPhoto {
  url: string;
  alt: string;
  /** Width divided by height. */
  ratio: number;
  /** CSS object-position for cropped views. */
  focus?: string;
  credit?: { author: string; license: string; href: string };
}
/** One photograph of "Shot at FrameSpot" in the visitor's language, ready for the client. */
export interface Shot extends ShotPhoto {
  id: string;
  category?: ShotCategory;
  /** The photograph was taken at `space`. False: the space only looks alike, and every view must say so. */
  verified: boolean;
  space: { slug: string; title: string; city: string; place: string; photo?: ShotPhoto };
}

/**
 * Photos shared before this day were given for the page of their space only (the wording in `photos.intro`), so they stay there.
 * shortcut: set it to the day this goes live.
 */
const SHARED_SINCE = new Date("2027-01-01");
/** shortcut: no paging in the gallery; add it when more than this are approved. */
const MOST = 60;

async function approved() {
  "use cache";
  cacheTag(SHOTS_TAG);
  cacheLife("minutes");
  const found = await shootPhotos().find({ status: "approved", createdAt: { $gte: SHARED_SINCE } }).sort({ _id: -1 }).limit(MOST).toArray();
  // shortcut: sizes aren't stored, so Cloudinary cuts every photo to 4:5 around its subject; store width and height at upload to show natural shapes.
  return found.map((p) => ({ id: p._id.toHexString(), slug: p.slug, url: imageUrl(p.publicId, p.version, "c_fill,g_auto,ar_4:5,w_1600") }));
}

/** One page of the home section: with fewer customer photos it keeps the sample photos. */
const HOME_LEAST = 6;

/** Approved customer photos, newest first. Until there are any (on the home page: a full page of them), credited sample photos, which the page must say (`demo`). */
export async function listShots({ copy, tx }: I18n): Promise<Record<"gallery" | "home", { shots: Shot[]; demo: boolean }>> {
  const [spaces, photos] = await Promise.all([
    listSpaces(),
    approved().catch((error) => {
      console.error("approved photos failed", error); // the home page must still open
      return [];
    }),
  ]);
  const bySlug = new Map(spaces.map((s) => [s.slug, s]));
  const photo = (p: Photo): ShotPhoto => ({
    url: p.url,
    alt: tx(p.alt),
    ratio: p.width && p.height ? p.width / p.height : 1.5,
    focus: p.focus,
    credit: p.credit && { author: p.credit.author, license: p.credit.license, href: p.credit.sourcePage },
  });
  const place = (s: Space, not?: Photo): Shot["space"] => {
    const district = term(s.district);
    const city = s.demo ? s.demo.place.split(",")[0] : district ? tx(district.label) : copy.discover.anyLocation;
    const other = s.photos.find((p) => p !== not);
    return { slug: s.slug, title: tx(s.title), city, place: s.demo?.place ?? [...new Set([city, copy.discover.anyLocation])].join(", "), photo: other && photo(other) };
  };

  const real = photos.flatMap(({ id, slug, url }): Shot[] => {
    const space = bySlug.get(slug);
    return space ? [{ id, url, alt: fmt(copy.photos.alt, { space: tx(space.title) }), ratio: 0.8, verified: true, space: place(space) }] : [];
  });
  const own = { gallery: { shots: real, demo: false }, home: { shots: real.slice(0, 12), demo: false } };
  if (real.length >= HOME_LEAST || !DEMO_LISTINGS) return own;

  // The stock photographs (`image`) were not taken at the space they are shown with; docs/IMAGE_CREDITS.md lists them.
  const shots = (frames as Frame[]).flatMap((f): (Shot & { home?: number })[] => {
    const space = bySlug.get(f.slug);
    const shown = f.photo ? space?.photos[f.photo - 1] : undefined;
    if (!space || (!shown && !f.image)) return [];
    const picture = shown ? { ...photo(shown), focus: undefined } : { url: `/images/demo/shots/${f.image}.webp`, alt: tx(f.alt!), credit: f.credit, focus: f.focus };
    return [{ id: f.image ?? `${f.slug}-${f.photo}`, ...picture, ratio: f.ratio, category: f.category, verified: !!shown, space: place(space, shown), home: f.home }];
  });
  return {
    gallery: real.length ? own.gallery : { shots, demo: true },
    home: { shots: shots.filter((s) => s.home).sort((a, b) => a.home! - b.home!), demo: true },
  };
}
