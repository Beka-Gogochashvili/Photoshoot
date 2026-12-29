import type { ReactNode } from "react";
import { CameraAperture } from "@/components/cinema/camera-aperture";
import { FilmCarousel } from "@/components/cinema/film-carousel";
import { filmItems } from "@/components/cinema/film-items";
import { HeroBlend } from "@/components/cinema/hero-blend";
import { RouteScope } from "@/components/route-scope";
import type { I18n } from "@/lib/locale";

/** Home hero: a lens above the search opens, as the page scrolls, onto the locations printed as film sleeves. */
export async function CinematicHero({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  const { landing } = i18n.copy;
  return (
    <section id="search" data-hero="" aria-labelledby="hero-title" className="ch">
      <RouteScope name="home" />
      <HeroBlend />
      <div data-hero-stage="" className="ch-stage">
        <FilmCarousel items={await filmItems(i18n)} copy={landing.film}>
          <CameraAperture label={landing.film.open} />
          <div className="ch-finder">
            <h1 id="hero-title" className="ch-title">{landing.heroTitle}</h1>
            {children}
          </div>
        </FilmCarousel>
      </div>
    </section>
  );
}
