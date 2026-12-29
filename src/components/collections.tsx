import { CollectionsCarousel } from "@/components/collections-carousel";
import type { I18n } from "@/lib/locale";

/** Search filters over the listings, each with a photo of a listing that filter returns and the studio light it hangs in (.cw[data-light]). Names live in landing.collections.items (same order). */
const COLLECTIONS = [
  { href: "/spaces?type=historic-building", photo: "/images/demo/garnier/01.webp", light: "historic" },
  { href: "/spaces?type=garden", photo: "/images/demo/kew-temperate/01.webp", light: "garden" },
  { href: "/spaces?type=industrial-space", photo: "/images/demo/tate/01.webp", light: "industrial" },
  { href: "/spaces?style=vintage", photo: "/images/demo/casa-loma/01.webp", light: "vintage" },
  { href: "/spaces?style=luxury", photo: "/images/demo/royal-pavilion/01.webp", light: "ornate" },
];

export function Collections({ i18n }: { i18n: I18n }) {
  const { items, ...copy } = i18n.copy.landing.collections;
  return <CollectionsCarousel items={COLLECTIONS.map((c, i) => ({ ...c, title: items[i] }))} copy={copy} />;
}
