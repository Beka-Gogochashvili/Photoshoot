import Link from "next/link";
import { CardPhotos } from "@/components/card-photos";
import { FavoriteButton } from "@/components/favorite-button";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import type { Space } from "@/modules/spaces/types";
import { term } from "@/modules/taxonomy/data";

/** Demo listings carry their real city and country; Tbilisi listings their district. */
export function spacePlace(space: Space, { copy, tx }: I18n) {
  const district = term(space.district);
  return space.demo ? space.demo.place : [district && tx(district.label), copy.discover.anyLocation].filter(Boolean).join(", ");
}

/**
 * A listing card's contents, for /spaces and the saved spaces; goes inside an element with the `ds-card` class.
 * `query` ("?date=…") is carried to the listing. `heading` keeps the page's outline in order.
 * Capacity and price stand on it only when the listing has them.
 */
export function SpaceCard({ space, i18n, heading: Heading, query = "", preload }: { space: Space; i18n: I18n; heading: "h2" | "h3"; query?: string; preload?: boolean }) {
  const { copy, tx } = i18n;
  const d = copy.discover;
  const title = tx(space.title);
  const type = term(space.type);
  const href = `/spaces/${space.slug}${query}`;
  const rate = !space.demo && space.hourlyRate;
  return (
    <>
      <div className="ds-card-media">
        <CardPhotos
          photos={space.photos.map((p) => ({ url: p.url, alt: tx(p.alt) }))}
          href={href}
          preload={preload}
          sizes="(min-width: 761px) 30vw, 92vw"
          labels={{ prev: copy.detail.prev, next: copy.detail.next, photoOf: copy.detail.photoOf }}
        />
        <FavoriteButton slug={space.slug} label={fmt(d.save, { name: title })} variant="photo" />
      </div>
      <div className="ds-card-body">
        <p className="ds-card-meta">{[type && tx(type.label), spacePlace(space, i18n)].filter(Boolean).join(" · ")}</p>
        <Heading className="ds-card-title">
          <Link href={href} className="ds-card-link">{title}</Link>
        </Heading>
        {(space.capacity || rate) && (
          <div className="ds-card-foot">
            {space.capacity && <span>{fmt(d.upTo, { count: space.capacity })}</span>}
            {rate && <span className="ds-price-tag"><b>{rate}</b> {d.perHour}</span>}
          </div>
        )}
      </div>
    </>
  );
}
