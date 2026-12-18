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

/** Supplied hero photographs (see docs/IMAGE_CREDITS.md), illustrative only; positions keep each room's subject in the 61.8% zone. */
const SLIDES = [
  { src: "/images/hero/historic-interior.webp", position: "58% 50%" },
  { src: "/images/hero/garden-courtyard.webp", position: "60% 50%" },
  { src: "/images/hero/hero-staircase.webp", position: "100% 30%" },
];

/** Editorial cards: two sample listings and one collection; copy lives in landing.cards (same order). */
const CARDS = [
  { href: "/spaces/painted-ceiling-apartment-sololaki", photo: "/images/spaces/sololaki-sample/03-gallery-ceiling.webp", position: "50% 30%" },
  { href: "/spaces?style=old-tbilisi", photo: "/images/site/balcony.webp", position: "50% 62%" },
  { href: "/spaces/daylight-cyclorama-studio-vera", photo: "/images/spaces/daylight-cyclorama-studio-vera/1.webp", position: "50% 45%" },
] as const;

export const Arrow = ({ className = "size-5" }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 16 9" className="gr-icon" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="m1 1 7 7 7-7" />
  </svg>
);

/** One search row: label in the first column, the control covering the whole row so a tap anywhere opens it. */
function Field({ label, children, note }: { label: string; children: ReactNode; note?: ReactNode }) {
  return (
    <label className="gr-field group">
      <span className="gr-label">{label}</span>
      {children}
      {note}
    </label>
  );
}

/** The hero search: submits to /spaces, which filters by district, space type and guests. */
export function HeroSearch({ search, i18n }: { search: Search; i18n: I18n }) {
  const { copy, tx } = i18n;
  const s = copy.landing.search;
  return (
    <form id="search" action="/spaces" aria-label={s.label} className="gr-search">
      <Field label={s.location}>
        <select name="district" defaultValue={search.district ?? ""} className="gr-control">
          <option value="">{s.anyLocation}</option>
          {districts.map((d) => <option key={d.slug} value={d.slug}>{tx(d.label)}</option>)}
        </select>
        <Chevron />
      </Field>
      <Field
        label={s.date}
        // Shown only while the date field has focus (its picker is open); always read by screen readers.
        note={<span id="date-note" className="gr-datenote sr-only group-focus-within:not-sr-only">{copy.search.availabilityNote}</span>}
      >
        <DateField name="date" defaultValue={search.date} placeholder={s.selectDate} describedBy="date-note" className="gr-control" placeholderClassName="gr-control" />
        <svg aria-hidden="true" viewBox="0 0 22 22" className="gr-icon gr-icon-cal" fill="none" stroke="currentColor" strokeWidth="1.3">
          <rect x="1.5" y="3.5" width="19" height="17" rx="2" />
          <path d="M1.5 8.5h19M6.5 1v4.5M15.5 1v4.5" />
        </svg>
      </Field>
      <Field label={s.type}>
        <select name="type" defaultValue={search.type ?? ""} className="gr-control">
          <option value="">{s.anyType}</option>
          {spaceTypes.map((t) => <option key={t.slug} value={t.slug}>{tx(t.label)}</option>)}
        </select>
        <Chevron />
      </Field>
      <Field label={s.guests}>
        <select name="guests" defaultValue={search.guests ?? ""} className="gr-control">
          <option value="">{s.anyGuests}</option>
          {GUEST_OPTIONS.map((n) => <option key={n} value={n}>{n === 1 ? s.guestOne : fmt(s.guestMany, { count: n })}</option>)}
        </select>
        <Chevron />
      </Field>
      <button type="submit" className="gr-submit">
        {s.submit}
        <Arrow className="size-5 shrink-0" />
      </button>
    </form>
  );
}

/** Home hero (Golden Ratio Editorial): copy and search beside the photograph, carousel controls, then three editorial cards. */
export function Hero({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  const { copy } = i18n;
  const l = copy.landing;
  const slides = SLIDES.map((s, i) => ({ ...s, alt: l.slides.alts[i], label: fmt(l.slides.slide, { n: i + 1, total: SLIDES.length }) }));

  return (
    <section aria-labelledby="hero-title" className="landing-hero gr">
      <RouteScope name="home" />
      <HeroSlides slides={slides} label={l.slides.label} prev={l.slides.prev} next={l.slides.next}>
        <div className="gr-copy">
          <h1 id="hero-title" className="gr-title">
            <span className="block">{l.heroTop}</span>
            <span className="block">{l.heroBottom}</span>
          </h1>
          <p className="gr-sub">{l.heroSub}</p>
          {children}
        </div>
      </HeroSlides>
      <ul id="collections" aria-label={l.cards.label} className="gr-cards">
        {CARDS.map((card, i) => (
          <li key={card.href} className="gr-card">
            <span className="gr-card-photo">
              <Image src={card.photo} alt="" fill sizes="(min-width: 768px) 31vw, 75vw" className="object-cover" style={{ objectPosition: card.position }} />
            </span>
            <p className="gr-card-label">{l.cards.items[i].label}</p>
            <h2 className="gr-card-title">
              <Link href={card.href}>{l.cards.items[i].title}</Link>
            </h2>
            <p className="gr-card-body">{l.cards.items[i].body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
