import { ExploreStack } from "@/components/explore-stack";
import type { I18n } from "@/lib/locale";
import { getSpaceBySlug, listFeaturedSpaces } from "@/modules/spaces/repository";
import { term } from "@/modules/taxonomy/data";

/** The stack, top to bottom. `short`: the name in the list beside it. */
const STACK: { slug: string; short?: string }[] = [
  { slug: "ephrussi", short: "Villa Ephrussi" },
  { slug: "kew-palm", short: "Palm House" },
  { slug: "battersea" },
  { slug: "casa-loma" },
];

export async function ExploreSpaces({ i18n }: { i18n: I18n }) {
  const { copy, tx } = i18n;
  const l = copy.landing;
  const chosen = (await Promise.all(STACK.map((s) => getSpaceBySlug(s.slug)))).filter((s) => s !== null);
  // These four are demo listings; with real listings the featured ones take their place.
  const spaces = chosen.length ? chosen : await listFeaturedSpaces(STACK.length);
  if (!spaces.length) return null;
  const items = spaces.map((space) => {
    const title = tx(space.title);
    const type = term(space.type);
    const district = term(space.district);
    const { url, width, height, alt } = space.photos[0];
    return {
      slug: space.slug,
      title,
      short: STACK.find((s) => s.slug === space.slug)?.short ?? title,
      type: type && tx(type.label),
      place: space.demo?.place ?? [district && tx(district.label), copy.discover.anyLocation].filter(Boolean).join(", "),
      photo: url,
      alt: tx(alt),
      ratio: width && height ? width / height : 1.5,
    };
  });
  return <ExploreStack items={items} copy={{ ...l.explore, viewSpace: l.viewSpace, close: copy.detail.close }} />;
}
