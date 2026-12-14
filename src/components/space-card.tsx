import Image from "next/image";
import Link from "next/link";
import { fmt } from "@/i18n/format";
import { copy, tx } from "@/lib/locale";
import { term } from "@/modules/taxonomy/data";
import type { Space } from "@/modules/spaces/types";

/** One-line shoot data strip (borrowed from Concept B): light · ceiling · capacity. */
export function specLine(space: Space) {
  const parts = [tx(space.light)];
  if (space.ceilingM > 0) parts.push(`${space.ceilingM} m ceiling`);
  parts.push(fmt(copy.card.upTo, { count: space.capacity }));
  return parts.join(" · ");
}

export function SpaceCard({ space, priority = false }: { space: Space; priority?: boolean }) {
  const style = term(space.styles[0]);
  const district = term(space.district);
  const cover = space.photos[0];

  return (
    <article className="group flex flex-col gap-3">
      <Link href={`/spaces/${space.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-bone">
        <Image
          src={cover.url}
          alt={tx(cover.alt)}
          fill
          priority={priority}
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
        {space.bookingMode === "instant" && (
          <span className="absolute left-3 top-3 bg-paper/95 px-2.5 py-1 text-xs">{copy.card.instant}</span>
        )}
      </Link>
      <div className="flex flex-col gap-0.5">
        <span className="label">
          {style && tx(style.label)} · {district && tx(district.label)}
        </span>
        <Link href={`/spaces/${space.slug}`} className="font-display text-2xl leading-tight hover:text-terracotta">
          {tx(space.title)}
        </Link>
        <span className="text-[13px] text-graphite">{specLine(space)}</span>
        <span className="mt-1 text-[15px]">
          <strong className="font-medium">{space.hourlyRate}</strong> {copy.card.perHour}
        </span>
      </div>
    </article>
  );
}
