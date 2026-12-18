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

/**
 * Slide 1 can show the private Highclere Castle reference photo (© Paul Highnam / Country Life, no publishing rights).
 * It is only switched on with HERO_REFERENCE_PHOTO=1 in the gitignored .env.local, and the file is gitignored, so it
 * never reaches the repository or a deployment. Replace it with a licensed photo before it can ship.
 */
const FIRST_SLIDE = process.env.HERO_REFERENCE_PHOTO === "1"
  ? { src: "/images/hero/reference/highclere.webp", position: "50% 50%", mobile: "47% 50%" }
  : { src: "/images/hero/v4-historic-interior.webp", position: "50% 50%", mobile: "28% 50%" };

/** Licensed Pexels photographs (see docs/IMAGE_CREDITS.md), illustrative only, not FrameSpot listings. */
const SLIDES = [
  FIRST_SLIDE,
  { src: "/images/hero/v4-photo-studio.webp", position: "50% 50%", mobile: "62% 50%" },
  { src: "/images/hero/v4-industrial-space.webp", position: "50% 50%", mobile: "45% 50%" },
  { src: "/images/hero/v4-garden-terrace.webp", position: "50% 50%", mobile: "40% 50%" },
];

/** Editorial cards below the hero: two sample listings and one collection; copy lives in landing.cards (same order). */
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
  <svg aria-hidden="true" viewBox="0 0 10 6" className="fh-icon" fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="m1 1 4 4 4-4" />
  </svg>
);

/** One search field: the label sits on top, the control covers the whole field so a tap anywhere opens it. */
function Field({ label, children, note }: { label: string; children: ReactNode; note?: ReactNode }) {
  return (
    <label className="fh-field group">
      <span className="fh-label">{label}</span>
      {children}
      {note}
    </label>
  );
}

/** The hero search: submits to /spaces with the same query params; guests is set on /spaces and kept here if present. */
export function HeroSearch({ search, i18n }: { search: Search; i18n: I18n }) {
  const { copy, tx } = i18n;
  const s = copy.landing.search;
  return (
    <form id="search" action="/spaces" aria-label={s.label} className="fh-search">
      <Field label={s.type}>
        <select name="type" defaultValue={search.type ?? ""} className="fh-control">
          <option value="">{s.anyType}</option>
          {spaceTypes.map((t) => <option key={t.slug} value={t.slug}>{tx(t.label)}</option>)}
        </select>
        <Chevron />
      </Field>
      <Field label={s.location}>
        <select name="district" defaultValue={search.district ?? ""} className="fh-control">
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
        <DateField name="date" defaultValue={search.date} placeholder={s.selectDate} describedBy="date-note" className="fh-control" placeholderClassName="fh-control" />
        <svg aria-hidden="true" viewBox="0 0 22 22" className="fh-icon fh-icon-cal" fill="none" stroke="currentColor" strokeWidth="1.3">
          <rect x="1.5" y="3.5" width="19" height="17" rx="2" />
          <path d="M1.5 8.5h19M6.5 1v4.5M15.5 1v4.5" />
        </svg>
      </Field>
      {search.guests && <input type="hidden" name="guests" value={search.guests} />}
      <button type="submit" className="fh-submit">
        {s.submit}
        <Arrow className="size-4 shrink-0" />
      </button>
    </form>
  );
}

/** Home hero (Fullscreen V4): rotating photographs behind a stationary navbar, headline, search and controls; editorial cards follow. */
export function Hero({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  const { copy, locale } = i18n;
  const l = copy.landing;
  const slides = SLIDES.map((s, i) => ({ ...s, alt: l.slides.alts[i], label: fmt(l.slides.slide, { n: i + 1, total: SLIDES.length }) }));

  return (
    <>
      <section aria-labelledby="hero-title" className="landing-hero fh">
        <RouteScope name="home" />
        <HeroSlides
          slides={slides}
          labels={{ region: l.slides.label, prev: l.slides.prev, next: l.slides.next, pause: l.slides.pause, play: l.slides.play }}
          note={l.slides.note}
          copy={
            <div className="fh-copy">
              <h1 id="hero-title" className="fh-title">
                {/* English breaks after "your"; Georgian wraps naturally. */}
                {locale === "en" ? (
                  <>
                    <span className="block">{l.heroTop}</span>
                    <span className="block">{l.heroBottom}</span>
                  </>
                ) : `${l.heroTop} ${l.heroBottom}`}
              </h1>
              <p className="fh-sub">{l.heroSub}</p>
            </div>
          }
        >
          {children}
        </HeroSlides>
      </section>
      <section aria-label={l.cards.label} className="fh-after">
        <ul id="collections" className="gr-cards">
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
    </>
  );
}
