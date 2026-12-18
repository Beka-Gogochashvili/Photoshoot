import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { DiscoverySearch, PopoverDismiss } from "@/components/discovery-search";
import { FavoriteButton } from "@/components/favorite-button";
import { readSearch } from "@/components/locations";
import { RouteScope } from "@/components/route-scope";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import { listSpaces } from "@/modules/spaces/repository";
import type { Space } from "@/modules/spaces/types";
import { amenities, districts, spaceTypes, styles, term } from "@/modules/taxonomy/data";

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
  const s = readDiscovery(params);
  const key = href(s);

  const pool = await listSpaces();
  const rates = pool.map((p) => p.hourlyRate);
  const range: [number, number] = [Math.min(...rates), Math.max(...rates)];
  const amenityOptions = amenities.filter((a) => pool.some((p) => p.amenities.includes(a.slug)));

  let spaces: Space[] = await listSpaces({ style: s.style, type: s.type, district: s.district, guests: s.guests, maxPrice: s.max, amenities: s.amenities });
  if (s.min) spaces = spaces.filter((p) => p.hourlyRate >= s.min!);
  if (s.sort !== "recommended") spaces = spaces.toSorted((a, b) => (s.sort === "price-asc" ? a.hourlyRate - b.hourlyRate : b.hourlyRate - a.hourlyRate));

  const sortLabels: Record<Sort, string> = { recommended: d.sortRecommended, "price-asc": d.sortPriceAsc, "price-desc": d.sortPriceDesc };
  const guestLabel = (n: number) => (n === 1 ? d.guestOne : fmt(d.guestMany, { count: n }));
  const guestValues = s.guests && !GUEST_OPTIONS.includes(s.guests) ? [...GUEST_OPTIONS, s.guests].sort((a, b) => a - b) : GUEST_OPTIONS;
  const districtLabel = s.district ? tx(term(s.district)!.label) : d.anyLocation;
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

  return (
    <div className="discover">
      <RouteScope name="discover" />
      <PopoverDismiss />
      <header className="ds-head">
        <h1 className="ds-title">{d.title}</h1>
        <p id="ds-notice" className="ds-notice">{d.notice}</p>
      </header>

      <DiscoverySearch
        key={`search-${key}`}
        labels={{ label: d.label, location: d.location, date: d.date, anyDate: d.anyDate, type: d.type, guests: d.guests, submit: d.submit }}
        summary={[`${districtLabel} · ${dateLabel},`, `${s.type ? typeLabel : d.summaryType} · ${s.guests ? guestLabel(s.guests) : d.summaryGuests}`]}
        district={{ value: s.district ?? "", options: [{ value: "", label: d.anyLocation }, ...districts.map((t) => ({ value: t.slug, label: tx(t.label) }))] }}
        type={{ value: s.type ?? "", options: [{ value: "", label: d.anyType }, ...spaceTypes.map((t) => ({ value: t.slug, label: tx(t.label) }))] }}
        guests={{ value: s.guests ? String(s.guests) : "", options: [{ value: "", label: d.anyGuests }, ...guestValues.map((n) => ({ value: String(n), label: guestLabel(n) }))] }}
        date={s.date}
        hidden={entries(s).filter(([k]) => !["district", "date", "type", "guests"].includes(k))}
        noteId="ds-notice"
      />

      <div className="ds-toolbar">
        <p className="ds-count" aria-live="polite">{spaces.length === 1 ? d.countOne : fmt(d.count, { count: spaces.length })}</p>

        <div className="ds-tools">
          <Pop label={styleLabel ? `${d.style}: ${styleLabel}` : d.style} active={!!styleLabel} summary={<span className="ds-tool-text">{styleLabel ?? d.style}</span>}>
            <ul className="ds-menu">
              {[{ slug: undefined, label: d.allStyles }, ...styles.map((t) => ({ slug: t.slug, label: tx(t.label) }))].map((t) => (
                <li key={t.slug ?? "all"}>
                  <Link href={href(s, { style: t.slug })} scroll={false} aria-current={s.style === t.slug ? "true" : undefined} className="ds-menu-item">{t.label}</Link>
                </li>
              ))}
            </ul>
          </Pop>

          <Pop label={d.filters} active={filterCount > 0} className="ds-pop-filters" summary={<span>{d.filters}{filterCount ? ` (${filterCount})` : ""}</span>}>
            <Form key={`filters-${key}`} action="/spaces" className="ds-panel-form">
              <Keep s={s} omit={["amenity", "min", "max"]} />
              <PriceFields s={s} d={d} range={range} />
              <fieldset className="ds-checks">
                <legend className="ds-legend">{d.amenities}</legend>
                {amenityOptions.map((a) => (
                  <label key={a.slug} className="ds-check">
                    <input type="checkbox" name="amenity" value={a.slug} defaultChecked={s.amenities.includes(a.slug)} />
                    <span>{tx(a.label)}</span>
                  </label>
                ))}
              </fieldset>
              <button type="submit" className="ds-apply">{d.apply}</button>
            </Form>
          </Pop>

          <Pop label={`${d.sortLabel}: ${sortLabels[s.sort]}`} summary={<><span className="ds-narrow-only">{d.sort}</span><span className="ds-only-wide">{sortLabels[s.sort]}</span></>}>
            <ul className="ds-menu">
              {SORTS.map((k) => (
                <li key={k}>
                  <Link href={href(s, { sort: k })} scroll={false} aria-current={s.sort === k ? "true" : undefined} className="ds-menu-item">{sortLabels[k]}</Link>
                </li>
              ))}
            </ul>
          </Pop>
        </div>
      </div>

      {(chips.length > 0 || styleLabel) && (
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
          {spaces.map((space, i) => {
            const title = tx(space.title);
            const district = term(space.district);
            return (
              <li key={space.id} className="ds-card">
                <Link href={`/spaces/${space.slug}${keepTrip}`} className="ds-card-link">
                  <span className="ds-photo">
                    <Image
                      src={space.photos[0].url}
                      alt={tx(space.photos[0].alt)}
                      fill
                      preload={i === 0}
                      sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                      className="object-cover"
                    />
                  </span>
                  <span className="ds-card-title">{title}</span>
                  <span className="ds-meta">
                    <span className="ds-meta-place">
                      {district && <>{tx(district.label)}<span aria-hidden="true" className="ds-dot">·</span></>}
                      {fmt(d.upTo, { count: space.capacity })}
                    </span>
                    <span className="ds-price-tag">{space.hourlyRate} {d.perHour}</span>
                  </span>
                </Link>
                <FavoriteButton slug={space.slug} label={fmt(d.save, { name: title })} variant="photo" />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
