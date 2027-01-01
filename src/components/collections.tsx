import { CollectionsCarousel } from "@/components/collections-carousel";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import { listSpaces } from "@/modules/spaces/repository";

/** Search filters over the listings. The cover is a photo of a listing the filter returns, printed with that place's name and city. Collection names live in landing.collections.items (same order). */
const COLLECTIONS = [
  { filter: { type: "historic-building" }, photo: "/images/demo/garnier/01.webp", name: ["Opéra", "Garnier"], city: "Paris", layout: "crown", ink: "#e4c5ae" },
  { filter: { type: "garden" }, photo: "/images/demo/kew-temperate/01.webp", name: ["Kew", "Gardens"], city: "London", layout: "base", ink: "#d3aaa3" },
  { filter: { type: "industrial-space" }, photo: "/images/demo/tate/01.webp", name: ["Tate Modern"], city: "London", layout: "side", ink: "#acbde4" },
  { filter: { style: "vintage" }, photo: "/images/demo/casa-loma/01.webp", name: ["Casa", "Loma"], city: "Toronto", layout: "base", ink: "#ef876b" },
  { filter: { style: "luxury" }, photo: "/images/demo/royal-pavilion/01.webp", name: ["Royal", "Pavilion"], city: "Brighton", layout: "crown", ink: "#f3e897" },
];

export async function Collections({ i18n }: { i18n: I18n }) {
  const { items, ...copy } = i18n.copy.landing.collections;
  const sleeves = await Promise.all(COLLECTIONS.map(async ({ filter, ...cover }, i) => {
    const spaces = await listSpaces(filter);
    return {
      ...cover,
      title: items[i],
      href: `/spaces?${Object.entries(filter).map((pair) => pair.join("="))}`,
      count: fmt(i18n.copy.discover.count, { count: spaces.length }),
      // The film inside the sleeve: other spaces of the collection.
      film: spaces.flatMap((s) => s.photos[0]?.url ?? []).filter((url) => url !== cover.photo).slice(0, 4),
    };
  }));
  return <CollectionsCarousel items={sleeves} copy={copy} />;
}
