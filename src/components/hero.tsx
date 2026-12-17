import Image from "next/image";
import type { ReactNode } from "react";
import type { I18n } from "@/lib/locale";

// Illustrative photo, really taken in Tbilisi (Elisa Ciuffarella, Unsplash); credits in docs/IMAGE_CREDITS.md.
const HERO_PHOTO = "/images/hero/tbilisi-staircase.webp";

/** Editorial spread: words and search on the left, one photograph on the right. `children` is the search form. */
export function Hero({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  const { copy } = i18n;
  return (
    <section aria-labelledby="hero-title" className="hero grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <figure className="hero-figure relative lg:order-2">
        <div className="hero-photo-frame relative overflow-hidden bg-rule">
          <Image src={HERO_PHOTO} alt={copy.home.heroAlt} fill preload sizes="(min-width: 1024px) 58vw, 100vw" className="hero-photo object-cover" />
        </div>
        <figcaption className="px-pad pt-2 text-xs text-muted lg:absolute lg:right-0 lg:bottom-0 lg:translate-y-full lg:text-right">
          {copy.home.heroCaption}
        </figcaption>
      </figure>

      <div id="search" className="flex scroll-mt-6 flex-col justify-center px-pad pt-6 pb-10 lg:order-1 lg:py-12 lg:pr-10">
        <p className="flex items-center gap-4 text-[15px]">
          <span>{copy.home.heroPlace}</span>
          <span aria-hidden="true" className="h-px w-12 bg-ink" />
          <span>{copy.home.heroWhen}</span>
        </p>
        <h1 id="hero-title" className="hero-title mt-5 lg:mt-7">
          <span className="block">{copy.home.heroTop}</span>{" "}
          <span className="block">{copy.home.heroBottom}</span>
        </h1>
        <p className="mt-3 max-w-[38ch] text-[17px] leading-relaxed text-muted lg:mt-6">{copy.home.heroIntro}</p>
        <div className="mt-6 max-w-[34rem] lg:mt-10">{children}</div>
      </div>
    </section>
  );
}
