import Link from "next/link";
import type { ReactNode } from "react";
import { DiscoverySearch, FilterSheet, SearchSummary } from "@/components/discovery-search";
import { InlineScript } from "@/components/inline-script";
import { dayName, readSearch } from "@/components/locations";
import { RouteScope } from "@/components/route-scope";
import { cleanQuery, matchesWords } from "@/components/spaces/keyword";
import { mapScript, MapSwitch, MapToggle } from "@/components/spaces/map-view";
import { SpacesBar } from "@/components/spaces/spaces-bar";
import { TypeRow } from "@/components/spaces/type-row";
import { SpacesMap } from "@/components/spaces/spaces-map";
import { SpaceCard, spacePlace } from "@/components/space-card";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import { filterOptions, listSpaces } from "@/modules/spaces/repository";
import type { Space } from "@/modules/spaces/types";
import { amenities, term, type Term } from "@/modules/taxonomy/data";

type Params = Record<string, string | string[] | undefined>;
const SORTS = ["recommended", "price-asc", "price-desc"] as const;
type Sort = (typeof SORTS)[number];
const GUEST_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30];

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const price = (v: string | string[] | undefined) => {
  const n = Number(first(v));
  return first(v) && Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
};

/** Everything /spaces reads from the URL: the home search fields plus keywords, style, price, amenities and sort. */
export function readDiscovery(params: Params) {
  let min = price(params.min);
  let max = price(params.max);
  if (min && max && min > max) [min, max] = [max, min];
  const sort = first(params.sort);
  const picked = [params.amenity ?? []].flat();
  return {
    ...readSearch(params),
    q: cleanQuery(first(params.q)),
    min,
    max,
    amenities: amenities.map((a) => a.slug).filter((slug) => picked.includes(slug)),
    sort: (SORTS as readonly string[]).includes(sort ?? "") ? (sort as Sort) : "recommended",
  };
}
type State = ReturnType<typeof readDiscovery>;

/** URL params for a state, in a stable order. */
function entries(s: State): [string, string][] {
  const out: [string, string][] = [];
  for (const k of ["q", "district", "date", "start", "end", "type", "guests", "style", "min", "max"] as const) if (s[k]) out.push([k, String(s[k])]);
  for (const a of s.amenities) out.push(["amenity", a]);
  if (s.sort !== "recommended") out.push(["sort", s.sort]);
  return out;
}
const href = (s: State, patch: Partial<State> = {}) => {
  const qs = new URLSearchParams(entries({ ...s, ...patch })).toString();
  return `/spaces${qs ? `?${qs}` : ""}`;
};
/** One thin icon per space type on the category row. */
const TYPE_ICONS: Record<string, ReactNode> = {
  all: <path d="M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z" />,
  apartment: <path d="M5 20V4h14v16M3.5 20h17M9 8h1.5M13.5 8H15M9 12h1.5M13.5 12H15M10.5 20v-4h3v4" />,
  studio: <><path d="M4 8.25h3.5L9 5.75h6l1.5 2.5H20V19H4Z" /><circle cx="12" cy="13.25" r="3.25" /></>,
  rooftop: <path d="M3.5 12 12 5l8.5 7M6 10.5V20h12v-9.5M9 20v-5h6v5" />,
  hotel: <path d="M4 19v-7h16v7M4 15.5h16M6 12V7h12v5M9 12V9.5h6V12" />,
  restaurant: <path d="M8 4v16M5.5 4v4a2.5 2.5 0 0 0 5 0V4M16.5 20v-7M16.5 13c-2 0-2.5-2-2.5-4.5S15 4 16.5 4Z" />,
  garden: <path d="M5 19C4 10 9 5 20 4c0 10-4.5 15-12 13.5M5 20c1.5-5 4.5-8 9-10" />,
  winery: <path d="M8 4h8c.5 5-.5 8-4 8S7.5 9 8 4ZM12 12v8M8.5 20h7" />,
  "industrial-space": <path d="M4 20V9l5 3.5V9l5 3.5V5h6v15ZM8 16.5h1.5M14 16.5h1.5" />,
  "historic-building": <path d="M4 9.5 12 4.5l8 5ZM6 9.5V17M10 9.5V17M14 9.5V17M18 9.5V17M4.5 17h15M3.5 20h17" />,
};

function PriceFields({ s, d, range }: { s: State; d: I18n["copy"]["discover"]; range: [number, number] }) {
  return (
    <fieldset className="sp-price">
      <legend>{d.priceLegend}</legend>
      <div>
        <label>
          <span>{d.min}</span>
          <input type="number" name="min" min={0} step={5} inputMode="numeric" defaultValue={s.min} placeholder={String(range[0])} />
        </label>
        <span aria-hidden="true">–</span>
        <label>
          <span>{d.max}</span>
          <input type="number" name="max" min={0} step={5} inputMode="numeric" defaultValue={s.max} placeholder={String(range[1])} />
        </label>
      </div>
    </fieldset>
  );
}

export async function Discovery({ params, i18n }: { params: Params; i18n: I18n }) {
  const { copy, tx } = i18n;
  const d = copy.discover;
  const t = copy.spaces;
  const options = filterOptions();
  const pool = await listSpaces();
  // Price, capacity and amenity controls appear only when every listing has that data (demo listings have none).
  const rates = pool.flatMap((p) => p.hourlyRate ?? []);
  const priced = rates.length > 0 && rates.length === pool.length;
  const sized = pool.length > 0 && pool.every((p) => p.capacity);
  const range: [number, number] = priced ? [Math.min(...rates), Math.max(...rates)] : [0, 0];
  const amenityOptions = amenities.filter((a) => pool.some((p) => p.amenities.includes(a.slug)));
  const sorts = priced ? SORTS : SORTS.filter((k) => !k.startsWith("price"));

  const read = readDiscovery(params);
  // Ignore URL params the controls above can't show (e.g. guests carried from the home search onto demo listings).
  const s: State = {
    ...read,
    district: options.locations.some((o) => o.slug === read.district) ? read.district : undefined,
    guests: sized ? read.guests : undefined,
    min: priced ? read.min : undefined,
    max: priced ? read.max : undefined,
    amenities: read.amenities.filter((a) => amenityOptions.some((o) => o.slug === a)),
    sort: (sorts as readonly string[]).includes(read.sort) ? read.sort : "recommended",
  };
  const key = href(s);

  let spaces: Space[] = await listSpaces({ style: s.style, type: s.type, district: s.district, guests: s.guests, maxPrice: s.max, amenities: s.amenities });
  if (s.min) spaces = spaces.filter((p) => (p.hourlyRate ?? 0) >= s.min!);
  if (s.sort !== "recommended") spaces = spaces.toSorted((a, b) => (s.sort === "price-asc" ? a.hourlyRate! - b.hourlyRate! : b.hourlyRate! - a.hourlyRate!));
  const anyLocation = options.demo ? copy.demo.anyLocation : d.anyLocation;

  const q = s.q;
  if (q) spaces = spaces.filter((p) => matchesWords(q, [p.title, ...[p.type, p.district, ...p.styles].flatMap((slug) => term(slug)?.label ?? [])].flatMap((t) => [t.en, t.ka]).concat(p.demo?.place ?? [])));

  const sortLabels: Record<Sort, string> = { recommended: d.sortRecommended, "price-asc": d.sortPriceAsc, "price-desc": d.sortPriceDesc };
  const guestLabel = (n: number) => (n === 1 ? d.guestOne : fmt(d.guestMany, { count: n }));
  const guestValues = s.guests && !GUEST_OPTIONS.includes(s.guests) ? [...GUEST_OPTIONS, s.guests].sort((a, b) => a - b) : GUEST_OPTIONS;
  const choices = (any: string, terms: Term[]) => [{ value: "", label: any }, ...terms.map((t) => ({ value: t.slug, label: tx(t.label) }))];
  const where = { label: t.where, value: s.district ?? "", options: choices(anyLocation, options.locations) };
  const kind = { label: t.kind, value: s.type ?? "", options: choices(d.anyType, options.types) };
  const when = { ...copy.calendar, label: t.when, anyDate: d.anyDate, note: copy.search.availabilityNote, months: copy.landing.months, days: copy.landing.days, weekdays: copy.detail.weekdays };
  const trip = { date: s.date, start: s.start, end: s.end };
  const hours = s.start ? `${s.start}${s.end ? `–${s.end}` : ""}` : "";
  const dateLabel = [s.date ? dayName(s.date, when.months) : d.anyDate, hours].filter(Boolean).join(", ");
  const nameOf = (c: typeof where) => c.options.find((o) => o.value === c.value)!.label;
  const search = [nameOf(where), nameOf(kind)].join(" · ");
  const without = (...names: string[]) => entries(s).filter(([k]) => !names.includes(k));
  // Date and guests travel to the listing so its booking controls start from the search.
  const carried = new URLSearchParams(Object.entries({ ...trip, guests: s.guests }).filter(([, v]) => v).map(([k, v]) => [k, String(v)]));
  const keepTrip = carried.size ? `?${carried}` : "";

  // Active filters, each removable.
  const chips: { label: string; href: string }[] = [
    ...(q ? [{ label: `“${q}”`, href: href(s, { q: undefined }) }] : []),
    ...(s.style ? [{ label: tx(term(s.style)!.label), href: href(s, { style: undefined }) }] : []),
    ...(s.guests ? [{ label: guestLabel(s.guests), href: href(s, { guests: undefined }) }] : []),
    ...(s.min || s.max ? [{ label: `${s.min ?? range[0]}–${s.max ?? range[1]} ₾`, href: href(s, { min: undefined, max: undefined }) }] : []),
    ...s.amenities.map((a) => ({ label: tx(term(a)!.label), href: href(s, { amenities: s.amenities.filter((x) => x !== a) }) })),
  ];
  const cleared = href(s, { q: undefined, style: undefined, guests: undefined, min: undefined, max: undefined, amenities: [] });

  const pins = spaces.flatMap((p) => (p.approxLocation && p.photos[0] ? [{
    slug: p.slug,
    title: tx(p.title),
    place: spacePlace(p, i18n),
    href: `/spaces/${p.slug}${keepTrip}`,
    photo: p.photos[0].url,
    price: !p.demo && p.hourlyRate ? `₾${p.hourlyRate}` : undefined,
    ...p.approxLocation,
  }] : []));

  return (
    <div className="sp">
      <RouteScope name="discover" />
      <InlineScript html={mapScript} />
      <div className="sp-results">
        <header className="sp-head">
          <h1 className="sp-title">{options.demo ? t.titleDemo : d.title}</h1>
          <p className="sp-notice">{options.demo ? copy.demo.sub : d.notice}</p>
        </header>

        <DiscoverySearch key={`search-${key}`} label={d.label} submit={t.search} where={where} when={when} kind={kind} trip={trip} hidden={without("district", "type", "date", "start", "end")} />

        <SpacesBar
          labels={{ keyword: t.keyword, keywordHint: t.keywordHint, keywordClear: t.keywordClear, changeSearch: t.changeSearch, filters: d.filters }}
          q={q}
          hidden={without("q")}
          summary={`${search} · ${dateLabel}`}
          filterCount={chips.length - (q ? 1 : 0)}
          sheetId="sp-sheet"
        >
          <MapToggle show={t.showMap} hide={t.hideMap} />
        </SpacesBar>

        <SearchSummary label={t.changeSearch} lines={[search, dateLabel]} />

        <TypeRow label={t.kind}>
          {[{ slug: undefined, label: t.allKinds }, ...options.types.filter((o) => pool.some((p) => p.type === o.slug)).map((o) => ({ slug: o.slug, label: tx(o.label) }))].map((o) => (
            <Link key={o.slug ?? "all"} href={href(s, { type: o.slug })} scroll={false} aria-current={s.type === o.slug ? "true" : undefined}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{TYPE_ICONS[o.slug ?? "all"]}</svg>
              {o.label}
            </Link>
          ))}
        </TypeRow>

        <div className="sp-count">
          <p aria-live="polite">{spaces.length === 1 ? d.countOne : fmt(d.count, { count: spaces.length })}</p>
          {/* With no results, the message below carries the same link. */}
          {chips.length > 0 && (
            <ul>
              {chips.map((c) => (
                <li key={c.label}><Link href={c.href} scroll={false} aria-label={fmt(d.remove, { name: c.label })} className="sp-chip">{c.label}<span aria-hidden="true">×</span></Link></li>
              ))}
              {spaces.length > 0 && <li><Link href={cleared} scroll={false} className="sp-clear">{d.clearAll}</Link></li>}
            </ul>
          )}
        </div>

        {spaces.length === 0 ? (
          <div className="sp-empty"><p>{d.empty}</p><Link href="/spaces" className="sp-clear">{d.clearAll}</Link></div>
        ) : (
          <ul aria-label={d.results} className="sp-cards">
            {spaces.map((space, i) => (
              <li key={space.id} data-slug={space.slug} className="ds-card">
                <SpaceCard space={space} i18n={i18n} heading="h2" query={keepTrip} preload={i === 0} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <SpacesMap
        pins={pins}
        missing={pins.length < spaces.length ? fmt(t.noPoint, { count: spaces.length - pins.length }) : undefined}
        labels={{ map: t.map, loading: t.mapLoading, failed: t.mapFailed, zoomIn: t.zoomIn, zoomOut: t.zoomOut, fit: t.fit, marker: t.marker, group: d.count, close: t.previewClose }}
      />
      <MapSwitch map={t.mapButton} list={t.listButton} />

      <FilterSheet
        key={`sheet-${key}`}
        copy={{ title: t.filterTitle, close: copy.nav.close, apply: t.apply }}
        selects={[
          { name: "district", ...where },
          { name: "type", ...kind },
          { name: "style", label: d.style, value: s.style ?? "", options: choices(d.allStyles, options.styles) },
          ...(sized ? [{ name: "guests", label: d.guests, value: s.guests ? String(s.guests) : "", options: [{ value: "", label: d.anyGuests }, ...guestValues.map((n) => ({ value: String(n), label: guestLabel(n) }))] }] : []),
          ...(sorts.length > 1 ? [{ name: "sort", label: d.sortLabel, value: s.sort, options: sorts.map((k) => ({ value: k, label: sortLabels[k] })) }] : []),
        ]}
        when={when}
        trip={trip}
        hidden={q ? [["q", q]] : []}
        reset={<Link href="/spaces" scroll={false} className="sp-clear">{d.clearAll}</Link>}
      >
        {priced && <PriceFields s={s} d={d} range={range} />}
        {amenityOptions.length > 0 && (
          <fieldset className="sp-checks">
            <legend>{d.amenities}</legend>
            {amenityOptions.map((a) => (
              <label key={a.slug}><input type="checkbox" name="amenity" value={a.slug} defaultChecked={s.amenities.includes(a.slug)} /><span>{tx(a.label)}</span></label>
            ))}
          </fieldset>
        )}
      </FilterSheet>
    </div>
  );
}
