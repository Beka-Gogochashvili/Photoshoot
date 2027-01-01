import { ExploreRail } from "@/components/explore-rail";
import type { I18n } from "@/lib/locale";
import { getSpaceBySlug, listFeaturedSpaces, listSpaces } from "@/modules/spaces/repository";
import { term } from "@/modules/taxonomy/data";

/** The homepage's own picks, which lead the row. */
const PICKS = ["ephrussi", "kew-palm", "battersea", "casa-loma"];
/** shortcut: one row is enough for the homepage, the rest is on /spaces; page through the catalogue here if that changes. */
const MOST_SPACES = 24;
/** shortcut: photos a card can preview, the whole gallery is on the listing; raise it if hosts ask. */
const MOST_PHOTOS = 20;

export async function ExploreSpaces({ i18n }: { i18n: I18n }) {
  const { copy, tx } = i18n;
  const picks = (await Promise.all(PICKS.map((slug) => getSpaceBySlug(slug)))).filter((s) => s !== null);
  // The picks are demo listings, followed by the rest of the demo catalogue. With real listings the featured ones take their place.
  const spaces = picks.length ? [...picks, ...(await listSpaces()).filter((s) => !PICKS.includes(s.slug))] : await listFeaturedSpaces(MOST_SPACES);
  const items = spaces.filter((s) => s.photos.length).slice(0, MOST_SPACES).map((space) => {
    const district = term(space.district);
    const city = space.demo ? space.demo.place.split(",")[0] : district ? tx(district.label) : copy.discover.anyLocation;
    return {
      slug: space.slug,
      title: tx(space.title),
      city,
      place: space.demo?.place ?? [...new Set([city, copy.discover.anyLocation])].join(", "),
      photos: space.photos.slice(0, MOST_PHOTOS).map(({ url, alt, width, height, focus }) => ({ url, alt: tx(alt), focus, ratio: width && height ? width / height : 1.5 })),
    };
  });
  if (!items.length) return null;
  return <ExploreRail items={items} copy={{ ...copy.landing.explore, save: copy.discover.save, close: copy.detail.close }} />;
}
