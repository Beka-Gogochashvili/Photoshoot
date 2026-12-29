import type { FilmItem } from "@/components/cinema/film-carousel";
import type { I18n } from "@/lib/locale";
import { listSpaces } from "@/modules/spaces/repository";

/** Printed covers of the demo listings: short title, ink, and type size where the title needs a smaller one. Order here is the carousel's order. */
const COVERS: Record<string, { lines: string[]; ink: string; size?: number }> = {
  ephrussi: { lines: ["Villa", "Ephrussi"], ink: "#ffe1a3", size: 17.2 },
  battersea: { lines: ["Battersea"], ink: "#adc2ff", size: 19 },
  "casa-loma": { lines: ["Casa", "Loma"], ink: "#ff835f" },
  "royal-pavilion": { lines: ["Royal", "Pavilion"], ink: "#e5df92", size: 17 },
  peabody: { lines: ["Peabody"], ink: "#f4d4ba", size: 18 },
  rose: { lines: ["Rose", "Room"], ink: "#ecab98" },
  portland: { lines: ["Portland"], ink: "#b5d889", size: 16 },
  "kew-palm": { lines: ["Palm", "House"], ink: "#ecd78a" },
  "kew-temperate": { lines: ["Temperate"], ink: "#b6dfe0", size: 13.8 },
  gardner: { lines: ["Gardner"], ink: "#ff8061", size: 16 },
  garnier: { lines: ["Garnier"], ink: "#e6bb83", size: 19 },
  biltmore: { lines: ["Biltmore"], ink: "#ffe2ab", size: 15 },
  palau: { lines: ["Palau"], ink: "#ff8766", size: 18 },
  stourhead: { lines: ["Stourhead"], ink: "#c4db98", size: 16 },
  tate: { lines: ["Tate"], ink: "#ffcf48" },
};
const INKS = Object.values(COVERS).map((c) => c.ink);
const ORDER = Object.keys(COVERS);
/** The longest word fits the sleeve, and the lines together leave most of the photograph free. */
const titleSize = (words: string[]) => Math.min(20, 150 / Math.max(...words.map((w) => w.length)), 40 / words.length);

/** Every listing with a photo, as a printed sleeve. Listings without a cover above print their own name. */
export async function filmItems({ tx }: Pick<I18n, "tx">): Promise<FilmItem[]> {
  const rank = (slug: string) => (ORDER.includes(slug) ? ORDER.indexOf(slug) : ORDER.length);
  const spaces = (await listSpaces()).filter((s) => s.photos.length > 0).sort((a, b) => rank(a.slug) - rank(b.slug));
  return spaces.map((s, i) => ({
    slug: s.slug,
    title: tx(s.title),
    place: s.demo?.place ?? "Tbilisi, Georgia",
    cover: COVERS[s.slug] ?? { lines: [tx(s.title)], ink: INKS[i % INKS.length], size: titleSize(tx(s.title).split(" ")) },
    photos: s.photos.slice(0, 4).map((p) => ({ src: p.url, focus: p.focus })),
  }));
}
