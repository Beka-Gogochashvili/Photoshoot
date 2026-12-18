"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type HeroSlide = { src: string; alt: string; position: string; label: string };

const ArrowLine = ({ flip = false }: { flip?: boolean }) => (
  <svg aria-hidden="true" viewBox="0 0 22 16" className={flip ? "-scale-x-100" : undefined} fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M21 8H1.5M8 1.5 1.5 8 8 14.5" />
  </svg>
);

/**
 * Hero photographs (crossfade, manual only) with the copy beside them and the  ←  1/3  →  controls below.
 * The copy is passed in, so the search form inside it keeps its values while the photograph changes.
 */
export function HeroSlides({ slides, label, prev, next, children }: { slides: HeroSlide[]; label: string; prev: string; next: string; children: ReactNode }) {
  const [active, setActive] = useState(0);
  const startX = useRef<number | null>(null);
  const go = (step: number) => setActive((a) => (a + step + slides.length) % slides.length);
  const keys = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };

  return (
    <div className="gr-hero">
      <div
        id="hero-photos"
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onKeyDown={keys}
        onPointerDown={(e) => { startX.current = e.clientX; }}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          const dx = e.clientX - startX.current;
          startX.current = null;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
        className="gr-photo"
      >
        {slides.map((s, i) => (
          <div key={s.src} role="group" aria-roledescription="slide" aria-label={s.label} aria-hidden={i !== active} data-active={i === active || undefined} className="gr-slide">
            <Image
              src={s.src}
              alt={s.alt}
              fill
              preload={i === 0}
              sizes="(min-width: 1024px) 70vw, 100vw"
              className="object-cover"
              style={{ objectPosition: s.position }}
            />
          </div>
        ))}
      </div>
      {children}
      <div role="group" aria-label={label} className="gr-nav" onKeyDown={keys}>
        <button type="button" onClick={() => go(-1)} aria-label={prev} aria-controls="hero-photos" className="gr-ctrl">
          <ArrowLine />
        </button>
        <p className="gr-count" aria-live="polite">
          <span aria-hidden="true">{active + 1}/{slides.length}</span>
          <span className="sr-only">{slides[active].label}</span>
        </p>
        <button type="button" onClick={() => go(1)} aria-label={next} aria-controls="hero-photos" className="gr-ctrl">
          <ArrowLine flip />
        </button>
      </div>
    </div>
  );
}
