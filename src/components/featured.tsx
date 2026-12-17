import Image from "next/image";
import Link from "next/link";
import type { I18n } from "@/lib/locale";
import { listFeaturedSpaces } from "@/modules/spaces/repository";
import type { Photo } from "@/modules/spaces/types";
import { term } from "@/modules/taxonomy/data";

// Asymmetric editorial layout on md+; a native swipeable strip on phones. Placement lives in globals.css (.featured).
// Slot shapes match the CSS: wide, tall, tall, wide.
const slotIsWide = [true, false, false, true];
const sizes = ["(min-width: 768px) 56vw, 80vw", "(min-width: 768px) 32vw, 80vw", "(min-width: 768px) 32vw, 80vw", "(min-width: 768px) 48vw, 80vw"];

export async function Featured({ i18n }: { i18n: I18n }) {
  const { copy, tx } = i18n;
  const spaces = await listFeaturedSpaces(4);
  // Each print uses a secondary photo whose shape suits its slot, so it doesn't repeat the grid's cover.
  const photoFor = (photos: Photo[], i: number) => {
    const rest = photos.slice(1);
    const wide = (p: Photo) => (p.width ?? 3) >= (p.height ?? 2);
    return rest.find((p) => wide(p) === slotIsWide[i]) ?? rest[0] ?? photos[0];
  };

  return (
    <section aria-labelledby="featured-title" className="pt-20 md:pt-32">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-pad">
        <div className="flex flex-col gap-2">
          <h2 id="featured-title" className="display text-h2">{copy.home.featured}</h2>
          <p className="text-sm text-muted">{copy.home.illustrative}</p>
        </div>
        <a href="#locations" className="inline-flex min-h-11 items-center gap-2 border-b border-ink text-[15px] transition-colors hover:border-wine hover:text-wine">
          {copy.home.allLocations}
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M7 1v12M2 8l5 5 5-5" />
          </svg>
        </a>
      </div>

      <ul className="featured mt-10 md:mt-14">
        {spaces.map((space, i) => {
          const district = term(space.district);
          const photo = photoFor(space.photos, i);
          return (
            <li key={space.id}>
              <Link href={`/spaces/${space.slug}`} className="group block">
                <div className="featured-photo reveal relative overflow-hidden bg-rule">
                  <Image src={photo.url} alt={tx(photo.alt)} fill sizes={sizes[i]} className="lift object-cover" />
                </div>
                <div className="mt-4 flex flex-col gap-1">
                  <span className="display text-h3 transition-colors group-hover:text-wine">{tx(space.title)}</span>
                  <span className="text-sm text-muted">
                    {district ? `${tx(district.label)} · ` : ""}
                    <span className="whitespace-nowrap tabular-nums">
                      {space.hourlyRate} {copy.card.perHour}
                    </span>
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
