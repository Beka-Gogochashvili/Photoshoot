import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { DateField } from "@/components/date-field";
import { HeroSlides } from "@/components/hero-slides";
import type { Search } from "@/components/locations";
import { RouteScope } from "@/components/route-scope";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import { districts, spaceTypes } from "@/modules/taxonomy/data";

const GUEST_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30];

/** Supplied hero photographs (see docs/IMAGE_CREDITS.md); positions are tuned to the approved board's crops. */
const SLIDES = [
  { src: "/images/hero/hero-staircase.webp", position: "100% 30%" },
  { src: "/images/hero/historic-interior.webp", position: "60% 45%" },
  { src: "/images/hero/garden-courtyard.webp", position: "60% 50%" },
];

const COLLECTIONS = [
  { key: "historic", href: "/spaces?style=old-tbilisi", photo: "/images/hero/historic-interior.webp", position: "50% 52%" },
  { key: "daylight", href: "/spaces?type=studio", photo: "/images/hero/daylight-studio.webp", position: "50% 55%" },
  { key: "garden", href: "/spaces?type=garden", photo: "/images/hero/garden-courtyard.webp", position: "38% 42%" },
] as const;

export const Arrow = ({ className = "size-5" }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 16 9" className="fh-icon pointer-events-none absolute right-0" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="m1 1 7 7 7-7" />
  </svg>
);

function Field({ label, children, note }: { label: string; children: ReactNode; note?: ReactNode }) {
  return (
    <label className="fh-field group">
      <span className="fh-label">{label}</span>
      <span className="relative flex items-center">{children}</span>
      {note}
    </label>
  );
}

/** The hero search: submits to /spaces, which filters by district, space type and guests. */
export function HeroSearch({ search, i18n }: { search: Search; i18n: I18n }) {
  const { copy, tx } = i18n;
  const s = copy.landing.search;
  return (
    <form id="search" action="/spaces" aria-label={s.label} className="fh-search">
      <Field label={s.location}>
        <select name="district" defaultValue={search.district ?? ""} className="fh-control cursor-pointer">
          <option value="">{s.anyLocation}</option>
          {districts.map((d) => <option key={d.slug} value={d.slug}>{tx(d.label)}</option>)}
        </select>
        <Chevron />
      </Field>
      <Field
        label={s.date}
        // Shown only while the date field has focus (its picker is open); always read by screen readers.
        note={<span id="date-note" className="fh-datenote sr-only group-focus-within:not-sr-only">{copy.search.availabilityNote}</span>}
      >
        <DateField name="date" defaultValue={search.date} placeholder={s.selectDate} describedBy="date-note" className="fh-control" />
        <svg aria-hidden="true" viewBox="0 0 22 22" className="fh-icon fh-icon-cal pointer-events-none absolute right-0" fill="none" stroke="currentColor" strokeWidth="1.3">
          <rect x="1.5" y="3.5" width="19" height="17" rx="2" />
          <path d="M1.5 8.5h19M6.5 1v4.5M15.5 1v4.5" />
        </svg>
      </Field>
      <Field label={s.type}>
        <select name="type" defaultValue={search.type ?? ""} className="fh-control cursor-pointer">
          <option value="">{s.anyType}</option>
          {spaceTypes.map((t) => <option key={t.slug} value={t.slug}>{tx(t.label)}</option>)}
        </select>
        <Chevron />
      </Field>
      <Field label={s.guests}>
        <select name="guests" defaultValue={search.guests ?? ""} className="fh-control cursor-pointer">
          <option value="">{s.anyGuests}</option>
          {GUEST_OPTIONS.map((n) => <option key={n} value={n}>{n === 1 ? s.guestOne : fmt(s.guestMany, { count: n })}</option>)}
        </select>
        <Chevron />
      </Field>
      <button type="submit" className="fh-submit">{s.submit}</button>
    </form>
  );
}

/** Home hero: one framed composition (stone margin, nav, photograph, search, collections) from the approved board. */
export function Hero({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  const { copy } = i18n;
  const l = copy.landing;
  const c = l.collections;
  const slides = SLIDES.map((s, i) => ({ ...s, alt: l.slides.alts[i], label: fmt(l.slides.slide, { n: i + 1, total: SLIDES.length }) }));

  return (
    <section aria-labelledby="hero-title" className="landing-hero fh">
      <RouteScope name="home" />
      <div className="fh-frame">
        <HeroSlides slides={slides} label={l.slides.label} prev={l.slides.prev} next={l.slides.next} />
        <div className="fh-copy">
          <h1 id="hero-title" className="fh-title">
            <span className="block">{l.heroTop}</span>
            <span className="block">{l.heroBottom}</span>
          </h1>
          <p className="fh-sub">{l.heroSub}</p>
          <Link href="/spaces" className="fh-link">
            {l.explore}
            <svg aria-hidden="true" viewBox="0 0 16 16" className="fh-link-arrow" fill="none" stroke="currentColor" strokeWidth="1.3">
              <path d="M2.5 13.5 13.5 2.5M5 2.5h8.5V11" />
            </svg>
          </Link>
        </div>
        {children}
        <ul id="collections" aria-label={c.label} className="fh-cards">
          {COLLECTIONS.map((item) => (
            <li key={item.key} className="fh-card group">
              <div className="fh-card-photo">
                <Image src={item.photo} alt="" fill sizes="(min-width: 1024px) 38vw, 80vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none" style={{ objectPosition: item.position }} />
              </div>
              <h2 className="fh-card-title">
                <Link href={item.href} className="after:absolute after:inset-0">{c[item.key].title}</Link>
              </h2>
              <p className="fh-card-body">{c[item.key].body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
