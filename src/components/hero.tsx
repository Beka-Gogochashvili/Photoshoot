import type { ReactNode } from "react";
import { HeroDateTime } from "@/components/hero-date-time";
import { HeroSlides } from "@/components/hero-slides";
import type { Search } from "@/components/locations";
import { RouteScope } from "@/components/route-scope";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import { filterOptions } from "@/modules/spaces/repository";

/**
 * Hero photographs (Pexels License, credited on the slide and in docs/IMAGE_CREDITS.md). Illustrative, not FrameSpot listings.
 * Phone and tablet crops are cut by scripts/hero-images.mjs. On landscape screens `position` places the 3:2 photo, `wide` on ultrawide ones.
 * `shade`: how strong the dark ground is behind the controls, 0 to 1.
 */
const SLIDES = [
  // The model's face stays above the search panel; on squarer screens that takes a slightly closer crop.
  { photo: "fashion", position: "50% 100%", wide: "50% 62%", zoom: 1.12, shade: 0.8, author: "Ron Lach", source: "https://www.pexels.com/photo/a-model-posing-for-a-photoshoot-7778897/" },
  { photo: "mocha", position: "50% 50%", wide: "50% 50%", shade: 0.6, author: "Israyosoy S.", source: "https://www.pexels.com/photo/professional-photography-studio-setup-with-lighting-30332804/" },
  { photo: "queluz", position: "50% 45%", wide: "50% 25%", shade: 1, place: "Queluz Palace", author: "Chirill Ceban", source: "https://www.pexels.com/photo/a-palace-interior-27043591/" },
  { photo: "loft", position: "50% 40%", wide: "50% 45%", shade: 0.85, author: "Wendy Wei", source: "https://www.pexels.com/photo/view-of-a-loft-style-living-room-with-a-brown-leather-sofa-20337840/" },
];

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
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="fh-field group">
      <span className="fh-label">{label}</span>
      {children}
    </label>
  );
}

/** The hero search: submits to /spaces with the same query params; guests is set on /spaces and kept here if present. */
export function HeroSearch({ search, i18n }: { search: Search; i18n: I18n }) {
  const { copy, tx } = i18n;
  const s = copy.landing.search;
  const options = filterOptions();
  return (
    <form id="search" action="/spaces" aria-label={s.label} className="fh-search">
      <Field label={s.type}>
        <select name="type" defaultValue={search.type ?? ""} className="fh-control">
          <option value="">{s.anyType}</option>
          {options.types.map((t) => <option key={t.slug} value={t.slug}>{tx(t.label)}</option>)}
        </select>
        <Chevron />
      </Field>
      <Field label={s.location}>
        <select name="district" defaultValue={search.district ?? ""} className="fh-control">
          <option value="">{options.demo ? copy.demo.anyLocation : s.anyLocation}</option>
          {options.locations.map((d) => <option key={d.slug} value={d.slug}>{tx(d.label)}</option>)}
        </select>
        <Chevron />
      </Field>
      <HeroDateTime
        date={search.date}
        start={search.start}
        end={search.end}
        copy={{ ...copy.calendar, label: s.date, anyDate: s.selectDate, note: copy.search.availabilityNote, months: copy.landing.months, days: copy.landing.days, weekdays: copy.detail.weekdays }}
      />
      {search.guests && <input type="hidden" name="guests" value={search.guests} />}
      <button type="submit" className="fh-submit">
        {s.submit}
        <Arrow className="size-4 shrink-0" />
      </button>
    </form>
  );
}

/** Home hero (Fullscreen V4): rotating photographs behind a stationary navbar, search and controls. Its heading is for screen readers only. */
export function Hero({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  const { copy } = i18n;
  const l = copy.landing;
  const slides = SLIDES.map(({ place, author, source, ...slide }, i) => ({
    ...slide,
    alt: l.slides.alts[i],
    label: fmt(l.slides.slide, { n: i + 1, total: SLIDES.length }),
    credit: { place, author, source, license: "Pexels License", licenseUrl: "https://www.pexels.com/license/" },
  }));

  return (
    <section aria-labelledby="hero-title" className="landing-hero fh">
      <RouteScope name="home" />
      <h1 id="hero-title" className="sr-only">{l.heroTitle}</h1>
      <HeroSlides
        slides={slides}
        labels={{ region: l.slides.label, prev: l.slides.prev, next: l.slides.next, pause: l.slides.pause, play: l.slides.play, photoBy: l.slides.photoBy }}
        note={l.slides.note}
      >
        {children}
      </HeroSlides>
    </section>
  );
}
