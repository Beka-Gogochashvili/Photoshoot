import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SpaceCard } from "@/components/space-card";
import { fmt } from "@/i18n/format";
import { copy, tx } from "@/lib/locale";
import { listSpaces } from "@/modules/spaces/repository";
import type { SpaceFilters } from "@/modules/spaces/types";
import { amenities, districts, spaceTypes, styles, term } from "@/modules/taxonomy/data";

export const metadata: Metadata = { title: copy.search.heading };

type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const many = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const num = (v: string | string[] | undefined) => {
  const n = Number(one(v));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

function parseFilters(params: Params): SpaceFilters {
  return {
    style: one(params.style),
    district: one(params.district),
    type: one(params.type),
    guests: num(params.guests),
    maxPrice: num(params.maxPrice),
    amenities: many(params.amenity),
    instantOnly: one(params.instant) === "1",
  };
}

export default function SearchPage({ searchParams }: PageProps<"/spaces">) {
  return (
    <div className="container-page pt-10">
      <h1 className="font-display text-5xl md:text-6xl">{copy.search.heading}</h1>
      <Suspense fallback={<p className="mt-10 text-graphite">…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const spaces = await listSpaces(filters);
  const activeStyle = filters.style;

  const styleHref = (slug?: string) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key === "style") continue;
      for (const v of many(value)) next.append(key, v);
    }
    if (slug) next.set("style", slug);
    const qs = next.toString();
    return qs ? `/spaces?${qs}` : "/spaces";
  };

  return (
    <>
      <nav aria-label={copy.search.style} className="mt-8 no-scrollbar flex gap-7 overflow-x-auto border-b border-line text-[15px]">
        <Link href={styleHref()} className={`shrink-0 pb-3.5 ${!activeStyle ? "border-b-2 border-ink" : "text-graphite hover:text-ink"}`}>
          {copy.search.allStyles}
        </Link>
        {styles.map((s) => (
          <Link
            key={s.slug}
            href={styleHref(s.slug)}
            className={`shrink-0 pb-3.5 ${activeStyle === s.slug ? "border-b-2 border-ink" : "text-graphite hover:text-ink"}`}
          >
            {tx(s.label)}
          </Link>
        ))}
      </nav>

      <div className="mt-10 grid gap-12 lg:grid-cols-[260px_minmax(0,1fr)]">
        <FilterPanel filters={filters} />
        <section aria-live="polite">
          <p className="label mb-6">
            {spaces.length === 1 ? copy.search.resultsOne : fmt(copy.search.results, { count: spaces.length })}
            {activeStyle && term(activeStyle) ? ` · ${tx(term(activeStyle)!.label)}` : ""}
          </p>
          {spaces.length === 0 ? (
            <p className="border-t border-line pt-8 text-lg text-graphite">{copy.search.noResults}</p>
          ) : (
            <div className="grid gap-x-7 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
              {spaces.map((space, i) => (
                <SpaceCard key={space.id} space={space} priority={i < 3} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

const selectClass = "w-full border-b border-line bg-transparent py-2 outline-none focus:border-ink";

function FilterPanel({ filters }: { filters: SpaceFilters }) {
  return (
    <form action="/spaces" className="flex flex-col gap-6 self-start lg:sticky lg:top-6">
      <span className="font-display text-2xl">{copy.search.filters}</span>
      {filters.style && <input type="hidden" name="style" value={filters.style} />}

      <label className="flex flex-col gap-1">
        <span className="label">{copy.search.district}</span>
        <select name="district" defaultValue={filters.district ?? ""} className={selectClass}>
          <option value="">{copy.search.districtPlaceholder}</option>
          {districts.map((d) => <option key={d.slug} value={d.slug}>{tx(d.label)}</option>)}
        </select>
      </label>

      <label className="flex flex-col gap-1">
        <span className="label">{copy.search.type}</span>
        <select name="type" defaultValue={filters.type ?? ""} className={selectClass}>
          <option value="">{copy.search.typePlaceholder}</option>
          {spaceTypes.map((t) => <option key={t.slug} value={t.slug}>{tx(t.label)}</option>)}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1">
          <span className="label">{copy.search.guests}</span>
          <input type="number" name="guests" min={1} defaultValue={filters.guests} className={selectClass} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="label">₾ / h max</span>
          <input type="number" name="maxPrice" min={0} step={10} defaultValue={filters.maxPrice} className={selectClass} aria-label={copy.search.priceMax} />
        </label>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-2">{copy.search.amenities}</legend>
        {amenities.map((a) => (
          <label key={a.slug} className="flex items-center gap-2.5 text-[15px]">
            <input type="checkbox" name="amenity" value={a.slug} defaultChecked={filters.amenities?.includes(a.slug)} className="size-4 accent-terracotta" />
            {tx(a.label)}
          </label>
        ))}
      </fieldset>

      <label className="flex items-center gap-2.5 text-[15px]">
        <input type="checkbox" name="instant" value="1" defaultChecked={filters.instantOnly} className="size-4 accent-terracotta" />
        {copy.search.instantOnly}
      </label>

      <div className="flex items-center gap-4">
        <button type="submit" className="bg-ink px-5 py-3 text-paper hover:bg-terracotta">{copy.search.apply}</button>
        <Link href="/spaces" className="text-[15px] underline underline-offset-4 hover:text-terracotta">{copy.search.reset}</Link>
      </div>
    </form>
  );
}
