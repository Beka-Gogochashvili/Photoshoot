import Link from "next/link";
import { CardPhotos } from "@/components/card-photos";
import { FavoriteButton } from "@/components/favorite-button";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import type { Space } from "@/modules/spaces/types";
import { term } from "@/modules/taxonomy/data";

/** Card icons: one thin stroke, sized by CSS. */
const Pin = () => (
  <svg aria-hidden="true" viewBox="0 0 16 16" className="ds-card-icon" fill="none" stroke="currentColor" strokeWidth="1.2">
    <path d="M8 14.5s-4.5-4.2-4.5-7.6a4.5 4.5 0 0 1 9 0c0 3.4-4.5 7.6-4.5 7.6Z" />
    <circle cx="8" cy="6.9" r="1.5" />
  </svg>
);
const Frames = () => (
  <svg aria-hidden="true" viewBox="0 0 16 16" className="ds-card-icon" fill="none" stroke="currentColor" strokeWidth="1.2">
    <rect x="1.5" y="4" width="10" height="8.5" rx="1" />
    <path d="M4.5 2h9a1 1 0 0 1 1 1v7" />
  </svg>
);
export const Go = () => (
  <svg aria-hidden="true" viewBox="0 0 20 12" className="ds-card-go" fill="none" stroke="currentColor" strokeWidth="1.2">
    <path d="M1 6h17M13 1l5 5-5 5" />
  </svg>
);

/**
 * A listing card's contents, for /spaces and the home page; goes inside an element with the `ds-card` class.
 * `query` ("?date=…") is carried to the listing. `heading` keeps the page's outline in order.
 */
export function SpaceCard({ space, i18n, heading: Heading, query = "", preload }: { space: Space; i18n: I18n; heading: "h2" | "h3"; query?: string; preload?: boolean }) {
  const { copy, tx } = i18n;
  const d = copy.discover;
  const title = tx(space.title);
  const district = term(space.district);
  const type = term(space.type);
  const href = `/spaces/${space.slug}${query}`;
  // Demo listings carry their real city and country; Tbilisi listings their district.
  const place = space.demo ? space.demo.place : [district && tx(district.label), d.anyLocation].filter(Boolean).join(", ");
  const count = space.photos.length;
  return (
    <>
      <div className="ds-card-media">
        <CardPhotos
          photos={space.photos.map((p) => ({ url: p.url, alt: tx(p.alt) }))}
          href={href}
          preload={preload}
          sizes="(min-width: 1024px) 31vw, (min-width: 768px) 46vw, 92vw"
          labels={{ prev: copy.detail.prev, next: copy.detail.next, photoOf: copy.detail.photoOf }}
        />
        <FavoriteButton slug={space.slug} label={fmt(d.save, { name: title })} variant="photo" />
      </div>
      <div className="ds-card-body">
        {type && <p className="ds-card-type">{tx(type.label)}</p>}
        <Heading className="ds-card-title">
          <Link href={href} className="ds-card-link">{title}</Link>
        </Heading>
        <p className="ds-card-place"><Pin />{place}</p>
        <div className="ds-card-foot">
          <span className="ds-card-count"><Frames />{count === 1 ? d.photoOne : fmt(d.photoMany, { count })}</span>
          {!space.demo && space.hourlyRate && <span className="ds-price-tag">{space.hourlyRate} {d.perHour}</span>}
          <Go />
        </div>
      </div>
    </>
  );
}
