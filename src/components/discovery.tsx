import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import { DiscoverySearch } from "@/components/discovery-search";
import { readSearch } from "@/components/locations";
import { RouteScope } from "@/components/route-scope";
import { SpaceCard } from "@/components/space-card";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import { filterOptions, listSpaces } from "@/modules/spaces/repository";
import type { Space } from "@/modules/spaces/types";
import { amenities, term } from "@/modules/taxonomy/data";

type Params = Record<string, string | string[] | undefined>;
const SORTS = ["recommended", "price-asc", "price-desc"] as const;
type Sort = (typeof SORTS)[number];
const GUEST_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30];

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const price = (v: string | string[] | undefined) => {
  const n = Number(first(v));
  return first(v) && Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
};

/** Everything /spaces reads from the URL: the home search fields plus style, price, amenities and sort. */
export function readDiscovery(params: Params) {
  let min = price(params.min);
  let max = price(params.max);
  if (min && max && min > max) [min, max] = [max, min];
  const sort = first(params.sort);
  const picked = [params.amenity ?? []].flat();
  return {
    ...readSearch(params),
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
  for (const k of ["district", "date", "start", "end", "type", "guests", "style", "min", "max"] as const) if (s[k]) out.push([k, String(s[k])]);
  for (const a of s.amenities) out.push(["amenity", a]);
  if (s.sort !== "recommended") out.push(["sort", s.sort]);
  return out;
}
const href = (s: State, patch: Partial<State> = {}) => {
  const qs = new URLSearchParams(entries({ ...s, ...patch })).toString();
  return `/spaces${qs ? `?${qs}` : ""}`;
};
/** Hidden inputs that keep every active param except the ones this form edits. */
const Keep = ({ s, omit }: { s: State; omit: string[] }) =>
  entries(s)
    .filter(([k]) => !omit.includes(k))
    .map(([k, v], i) => <input key={`${k}-${i}`} type="hidden" name={k} value={v} />);

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 16 9" className="ds-chevron-sm" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="m1 1 7 7 7-7" /></svg>
);

/** Toolbar menu: a disclosure (details/summary), so it works by keyboard without extra script. */
function Pop({ label, summary, active, children, className = "" }: { label: string; summary: ReactNode; active?: boolean; children: ReactNode; className?: string }) {
  return (
    <details data-pop className={`ds-pop ${className}`}>
      <summary aria-label={label} className="ds-tool" data-active={active || undefined}>{summary}<Chevron /></summary>
      <div className="ds-panel">{children}</div>
    </details>
  );
}

function PriceFields({ s, d, range }: { s: State; d: I18n["copy"]["discover"]; range: [number, number] }) {
  return (
    <fieldset className="ds-price">
      <legend className="ds-legend">{d.priceLegend}</legend>
      <div className="ds-price-row">
        <label className="ds-num">
          <span>{d.min}</span>
          <input type="number" name="min" min={0} step={5} inputMode="numeric" defaultValue={s.min} placeholder={String(range[0])} />
        </label>
        <span aria-hidden="true" className="ds-dash">–</span>
        <label className="ds-num">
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
    district: options.locations.some((t) => t.slug === read.district) ? read.district : undefined,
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

  const sortLabels: Record<Sort, string> = { recommended: d.sortRecommended, "price-asc": d.sortPriceAsc, "price-desc": d.sortPriceDesc };
  const guestLabel = (n: number) => (n === 1 ? d.guestOne : fmt(d.guestMany, { count: n }));
  const guestValues = s.guests && !GUEST_OPTIONS.includes(s.guests) ? [...GUEST_OPTIONS, s.guests].sort((a, b) => a - b) : GUEST_OPTIONS;
  const districtLabel = s.district ? tx(term(s.district)!.label) : anyLocation;
  const typeLabel = s.type ? tx(term(s.type)!.label) : d.anyType;
  // Date and guests travel to the listing so its booking controls start from the search.
  const trip = new URLSearchParams(Object.entries({ date: s.date, start: s.start, end: s.end, guests: s.guests }).filter(([, v]) => v).map(([k, v]) => [k, String(v)]));
  const keepTrip = trip.size ? `?${trip}` : "";
  const day = s.date ? new Intl.DateTimeFormat(i18n.locale === "ka" ? "ka-GE" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${s.date}T00:00:00Z`)) : d.anyDate;
  const dateLabel = s.start ? `${day} ${s.start}${s.end ? `–${s.end}` : ""}` : day;
  const styleLabel = s.style ? tx(term(s.style)!.label) : undefined;

  // Active filters from the Filters menu, each removable; style shows in its own menu.
  const chips: { label: string; href: string }[] = [
    ...(s.min || s.max ? [{ label: `${s.min ?? range[0]}–${s.max ?? range[1]} ₾`, href: href(s, { min: undefined, max: undefined }) }] : []),
    ...s.amenities.map((a) => ({ label: tx(term(a)!.label), href: href(s, { amenities: s.amenities.filter((x) => x !== a) }) })),
  ];
  const filterCount = (s.min || s.max ? 1 : 0) + s.amenities.length;

  // The English page title is the only text set in this italic, so only this page preloads it.
  if (i18n.locale === "en") preload("/fonts/newsreader-italic-v1.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <div className="discover">
      <RouteScope name="discover" />
      <header className="ds-head">
        <h1 className="ds-title">{options.demo ? copy.demo.discoverTitle : d.title}</h1>
        <p id="ds-notice" className="ds-notice">{options.demo ? copy.demo.sub : d.notice}</p>
      </header>

      <DiscoverySearch
        key={`search-${key}`}
        labels={{ label: d.label, location: d.location, date: d.date, anyDate: d.anyDate, type: d.type, guests: d.guests, submit: d.submit }}
        summary={[`${districtLabel} · ${typeLabel}`, sized ? `${dateLabel} · ${s.guests ? guestLabel(s.guests) : d.summaryGuests}` : dateLabel]}
        district={{ value: s.district ?? "", options: [{ value: "", label: anyLocation }, ...options.locations.map((t) => ({ value: t.slug, label: tx(t.label) }))] }}
        type={{ value: s.type ?? "", options: [{ value: "", label: d.anyType }, ...options.types.map((t) => ({ value: t.slug, label: tx(t.label) }))] }}
        guests={{ value: s.guests ? String(s.guests) : "", options: [{ value: "", label: d.anyGuests }, ...guestValues.map((n) => ({ value: String(n), label: guestLabel(n) }))], disabled: !sized }}
        date={s.date}
        hidden={entries(s).filter(([k]) => !["district", "date", "type", "guests"].includes(k))}
        noteId="ds-notice"
      />

      <div className="ds-toolbar">
        <p className="ds-count" aria-live="polite">{spaces.length === 1 ? d.countOne : fmt(d.count, { count: spaces.length })}</p>

        <div className="ds-tools">
          <Pop label={styleLabel ? `${d.style}: ${styleLabel}` : d.style} active={!!styleLabel} summary={<span className="ds-tool-text">{styleLabel ?? d.style}</span>}>
            <ul className="ds-menu">
              {[{ slug: undefined, label: d.allStyles }, ...options.styles.map((t) => ({ slug: t.slug, label: tx(t.label) }))].map((t) => (
                <li key={t.slug ?? "all"}>
                  <Link href={href(s, { style: t.slug })} scroll={false} aria-current={s.style === t.slug ? "true" : undefined} className="ds-menu-item">{t.label}</Link>
                </li>
              ))}
            </ul>
          </Pop>

          {(priced || amenityOptions.length > 0) && <Pop label={d.filters} active={filterCount > 0} className="ds-pop-filters" summary={<span>{d.filters}{filterCount ? ` (${filterCount})` : ""}</span>}>
            <Form key={`filters-${key}`} action="/spaces" className="ds-panel-form">
              <Keep s={s} omit={["amenity", "min", "max"]} />
              {priced && <PriceFields s={s} d={d} range={range} />}
              {amenityOptions.length > 0 && <fieldset className="ds-checks">
                <legend className="ds-legend">{d.amenities}</legend>
                {amenityOptions.map((a) => (
                  <label key={a.slug} className="ds-check">
                    <input type="checkbox" name="amenity" value={a.slug} defaultChecked={s.amenities.includes(a.slug)} />
                    <span>{tx(a.label)}</span>
                  </label>
                ))}
              </fieldset>}
              <button type="submit" className="ds-apply">{d.apply}</button>
            </Form>
          </Pop>}

          {sorts.length > 1 && <Pop label={`${d.sortLabel}: ${sortLabels[s.sort]}`} summary={<><span className="ds-narrow-only">{d.sort}</span><span className="ds-only-wide">{sortLabels[s.sort]}</span></>}>
            <ul className="ds-menu">
              {sorts.map((k) => (
                <li key={k}>
                  <Link href={href(s, { sort: k })} scroll={false} aria-current={s.sort === k ? "true" : undefined} className="ds-menu-item">{sortLabels[k]}</Link>
                </li>
              ))}
            </ul>
          </Pop>}
        </div>
      </div>

      {/* With no results, the message below carries the same link. */}
      {(chips.length > 0 || (styleLabel && spaces.length > 0)) && (
        <ul className="ds-chips">
          {chips.map((c) => (
            <li key={c.label}>
              <Link href={c.href} scroll={false} aria-label={fmt(d.remove, { name: c.label })} className="ds-chip">
                {c.label}<span aria-hidden="true" className="ds-x">×</span>
              </Link>
            </li>
          ))}
          <li><Link href={href(s, { style: undefined, min: undefined, max: undefined, amenities: [] })} scroll={false} className="ds-clear">{d.clearAll}</Link></li>
        </ul>
      )}

      {spaces.length === 0 ? (
        <div className="ds-empty">
          <p>{d.empty}</p>
          <Link href="/spaces" className="ds-clear">{d.clearAll}</Link>
        </div>
      ) : (
        <ul aria-label={d.results} className="ds-grid">
          {spaces.map((space, i) => (
            <li key={space.id} className="ds-card">
              <SpaceCard space={space} i18n={i18n} heading="h2" query={keepTrip} preload={i === 0} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
