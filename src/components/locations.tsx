import Image from "next/image";
import Link from "next/link";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import { listSpaces } from "@/modules/spaces/repository";
import type { Space } from "@/modules/spaces/types";
import { districts, spaceTypes, styles, term } from "@/modules/taxonomy/data";

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

/** Search params for /spaces (and the home search, which submits there): style, type, district, guests, date. */
export function readSearch(params: Params) {
  const guests = Number(one(params.guests));
  const hour = (v: string | undefined) => (/^([01]\d|2[0-3]):00$/.test(v ?? "") ? v : undefined);
  const start = hour(one(params.start));
  let end = hour(one(params.end));
  if (start && end && end <= start) end = undefined;
  return {
    style: styles.some((s) => s.slug === one(params.style)) ? one(params.style) : undefined,
    type: spaceTypes.some((t) => t.slug === one(params.type)) ? one(params.type) : undefined,
    district: districts.some((d) => d.slug === one(params.district)) ? one(params.district) : undefined,
    guests: Number.isInteger(guests) && guests > 0 ? guests : undefined,
    // Kept in the URL for booking; does not filter until availability exists.
    date: /^\d{4}-\d{2}-\d{2}$/.test(one(params.date) ?? "") ? one(params.date) : undefined,
    // Start and end hour (HH:00, 24-hour), kept like the date; no availability filtering yet.
    start,
    end,
  };
}
export type Search = ReturnType<typeof readSearch>;

const hrefWith = (basePath: string, search: Search, style?: string) => {
  const q = new URLSearchParams();
  if (search.date) q.set("date", search.date);
  if (search.start) q.set("start", search.start);
  if (search.end) q.set("end", search.end);
  if (search.district) q.set("district", search.district);
  if (search.type) q.set("type", search.type);
  if (search.guests) q.set("guests", String(search.guests));
  if (style) q.set("style", style);
  const qs = q.toString();
  return `${basePath}${qs ? `?${qs}` : ""}#locations`;
};

const fieldClass = "min-h-11 w-full border-b border-ink/70 bg-transparent py-2 text-base focus-visible:border-wine";

/** Date, district, people. `compact` is the two-by-two version used in the hero. */
export function SearchForm({ basePath, search, i18n, compact = false }: { basePath: string; search: Search; i18n: I18n; compact?: boolean }) {
  const { copy, tx } = i18n;
  return (
    <form
      action={`${basePath}#locations`}
      aria-label={copy.home.searchHeading}
      className={`grid items-start gap-x-6 gap-y-5 ${compact ? "grid-cols-2 md:gap-x-8" : "md:grid-cols-[1.3fr_1fr_0.6fr_auto] md:gap-x-10"}`}
    >
      {search.style && <input type="hidden" name="style" value={search.style} />}
      {search.type && <input type="hidden" name="type" value={search.type} />}
      <label className="flex flex-col gap-1">
        <span className="caps text-muted">{copy.search.date}</span>
        <input type="date" name="date" defaultValue={search.date} aria-describedby="date-note" className={fieldClass} />
        <span id="date-note" className="text-sm leading-snug text-muted">{copy.search.availabilityNote}</span>
      </label>
      <label className="flex flex-col gap-1">
        <span className="caps text-muted">{copy.search.district}</span>
        <select name="district" defaultValue={search.district ?? ""} className={`${fieldClass} cursor-pointer`}>
          <option value="">{copy.search.anyDistrict}</option>
          {districts.map((d) => (
            <option key={d.slug} value={d.slug}>{tx(d.label)}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="caps text-muted">{copy.search.guests}</span>
        <input type="number" name="guests" min={1} max={100} inputMode="numeric" defaultValue={search.guests} className={fieldClass} />
      </label>
      <button type="submit" className={`min-h-12 bg-action px-8 text-base text-on-action transition-colors hover:bg-action-deep ${compact ? "mt-5 self-start" : "md:mt-5"}`}>
        {copy.search.submit}
      </button>
    </form>
  );
}

export function StyleFilters({ basePath, search, i18n }: { basePath: string; search: Search; i18n: I18n }) {
  const { copy, tx } = i18n;
  return (
    <nav aria-label={copy.home.styleHeading} className="flex flex-wrap gap-x-7 gap-y-1 border-y border-rule py-3 text-[15px]">
      {[{ slug: undefined, label: copy.search.allStyles }, ...styles.map((s) => ({ slug: s.slug, label: tx(s.label) }))].map((s) => {
        const active = search.style === s.slug;
        return (
          <Link
            key={s.slug ?? "all"}
            href={hrefWith(basePath, search, s.slug)}
            aria-current={active ? "page" : undefined}
            scroll={false}
            className={`inline-flex min-h-11 items-center underline-offset-6 transition-colors ${active ? "text-wine underline" : "text-muted hover:text-ink"}`}
          >
            {s.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Search block for /spaces (the home page puts the form in its hero instead). */
export function SearchPanel({ basePath, search, i18n }: { basePath: string; search: Search; i18n: I18n }) {
  return (
    <section id="search" aria-labelledby="search-title" className="scroll-mt-6 px-pad pt-14 md:pt-20">
      <h1 id="search-title" className="display text-h2">{i18n.copy.home.searchHeading}</h1>
      <div className="mt-8 md:mt-10">
        <SearchForm basePath={basePath} search={search} i18n={i18n} />
      </div>
    </section>
  );
}

export async function LocationsGrid({ basePath, search, i18n }: { basePath: string; search: Search; i18n: I18n }) {
  const { copy, tx } = i18n;
  const spaces: Space[] = await listSpaces({ style: search.style, type: search.type, district: search.district, guests: search.guests });

  return (
    <section id="locations" aria-labelledby="locations-title" className="scroll-mt-4 px-pad pt-20 pb-16 md:pt-28">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 id="locations-title" className="display text-h2">{copy.home.allLocations}</h2>
        <div className="flex flex-col gap-1 text-sm text-muted md:items-end">
          <p aria-live="polite" className="text-base text-ink">
            {spaces.length === 1 ? copy.home.countOne : fmt(copy.home.count, { count: spaces.length })}
          </p>
          <p>{copy.home.illustrative}</p>
        </div>
      </div>

      <div className="mt-8">
        <StyleFilters basePath={basePath} search={search} i18n={i18n} />
      </div>

      {spaces.length === 0 ? (
        <div className="mt-12 flex flex-col items-start gap-4">
          <p className="text-lg">{copy.home.empty}</p>
          <Link href={`${basePath}#locations`} className="inline-flex min-h-11 items-center underline underline-offset-6 hover:text-wine">
            {copy.home.showAll}
          </Link>
        </div>
      ) : (
        <ul className="mt-12 grid gap-x-10 gap-y-14 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-12 lg:gap-y-20">
          {spaces.map((space) => {
            const district = term(space.district);
            return (
              <li key={space.id}>
                <Link href={`/spaces/${space.slug}`} className="group flex h-full flex-col">
                  <div className="reveal relative aspect-[3/2] overflow-hidden bg-rule">
                    <Image
                      src={space.photos[0].url}
                      alt={tx(space.photos[0].alt)}
                      fill
                      sizes="(min-width: 1024px) 31vw, (min-width: 768px) 46vw, 92vw"
                      className="lift object-cover"
                    />
                  </div>
                  <div className="mt-5 flex items-baseline justify-between gap-4">
                    <h3 className="display text-h3 transition-colors group-hover:text-wine">{tx(space.title)}</h3>
                  </div>
                  {district && <p className="caps mt-2 text-muted">{tx(district.label)}</p>}
                  <p className="mt-3 max-w-[48ch] text-[15px] leading-relaxed text-muted">{tx(space.summary)}</p>
                  <p className="mt-auto pt-4">
                    <span className="block border-t border-rule pt-3 tabular-nums">
                      {space.hourlyRate} {copy.card.perHour}
                    </span>
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
