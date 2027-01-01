import type { ReactNode } from "react";
import { FloatHeader } from "@/components/float-header";
import { HeroSlides } from "@/components/hero-slides";
import { RouteScope } from "@/components/route-scope";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";

/** File names in public/images/hero/v5 (scripts/hero-images.mjs), in the order shown. Credits: docs/IMAGE_CREDITS.md. */
const PHOTOS = ["fashion", "queluz", "mocha", "loft"];

/** Home hero: four photographs that take turns behind the headline and the search. */
export function Hero({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  const { heroTitle, slides } = i18n.copy.landing;
  return (
    <section id="search" data-hero="" aria-labelledby="hero-title" className="ph">
      <RouteScope name="home" />
      <FloatHeader />
      <HeroSlides
        slides={PHOTOS.map((photo, i) => ({ photo, alt: slides.alts[i], label: fmt(slides.slide, { n: i + 1, total: PHOTOS.length }) }))}
        copy={{ label: slides.label, pause: slides.pause, play: slides.play }}
      >
        <div className="ch-finder">
          <h1 id="hero-title" className="ch-title">{heroTitle}</h1>
          {children}
        </div>
      </HeroSlides>
    </section>
  );
}
