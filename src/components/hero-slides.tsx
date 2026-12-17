"use client";

import Image from "next/image";
import { useState } from "react";

export type HeroSlide = { src: string; alt: string; position: string; label: string };

const ArrowLine = ({ flip = false }: { flip?: boolean }) => (
  <svg aria-hidden="true" viewBox="0 0 22 16" className={`fh-arrow ${flip ? "-scale-x-100" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M21 8H1.5M8 1.5 1.5 8 8 14.5" />
  </svg>
);

/** Hero photographs with manual controls only (no autoplay). Photo and controls are placed against the hero frame in CSS. */
export function HeroSlides({ slides, label, prev, next }: { slides: HeroSlide[]; label: string; prev: string; next: string }) {
  const [active, setActive] = useState(0);
  const go = (n: number) => setActive((n + slides.length) % slides.length);

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="fh-photo">
        {slides.map((s, i) => (
          <div
            key={s.src}
            role="group"
            aria-roledescription="slide"
            aria-label={s.label}
            aria-hidden={i !== active}
            className={`absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${i === active ? "opacity-100" : "opacity-0"}`}
          >
            <Image
              src={s.src}
              alt={s.alt}
              fill
              preload={i === 0}
              sizes="(min-width: 1024px) 82vw, 100vw"
              className="object-cover"
              style={{ objectPosition: s.position }}
            />
            {/* Later photos are brighter on the left than the staircase, so they get extra shade behind the copy. */}
            {i > 0 && <div aria-hidden="true" className="fh-slide-shade" />}
          </div>
        ))}
      </div>
      <div className="fh-controls">
        <button type="button" onClick={() => go(active - 1)} aria-label={prev} className="fh-ctrl">
          <ArrowLine />
        </button>
        {slides.map((s, i) => (
          <button key={s.src} type="button" onClick={() => go(i)} aria-label={s.label} aria-current={i === active} className="fh-dot">
            <span />
          </button>
        ))}
        <button type="button" onClick={() => go(active + 1)} aria-label={next} className="fh-ctrl">
          <ArrowLine flip />
        </button>
      </div>
    </div>
  );
}
