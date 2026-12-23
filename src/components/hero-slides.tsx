"use client";

import { createContext, useEffect, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";

/** `photo`: file name in public/images/hero/v5. `credit`: who took it and its license, shown for the current slide. */
export type HeroSlide = {
  photo: string; alt: string; position: string; wide: string; label: string;
  /** Closer crop on landscape screens squarer than 17:10, cut from the top. */
  zoom?: number;
  /** Strength (0–1) of the dark ground behind the headline (`copy`; `stack` below 64rem) and the controls (`foot`). */
  shade: { copy: number; foot: number; stack: number };
  credit: { place?: string; author: string; source: string; license: string; licenseUrl: string };
};

/**
 * The three framings of each photo (scripts/hero-images.mjs), first match wins. A photo covers the screen, so it is drawn
 * as wide as the screen or as its height asks for, whichever is more; `sizes` says so and each screen gets its own resolution.
 */
const FRAMES = [
  { frame: "phone", media: "(orientation: portrait) and (max-width: 767px)", widths: [480, 750, 960, 1280], sizes: "max(100vw, 50vh)" },
  { frame: "tablet", media: "(orientation: portrait) and (min-width: 768px)", widths: [768, 1152, 1536, 2048], sizes: "max(100vw, 75vh)" },
  { frame: "land", media: "(orientation: landscape)", widths: [1280, 1920, 2560, 3840], sizes: "max(100vw, 150vh)" },
];
const file = (photo: string, frame: string, width: number, type: string) => `/images/hero/v5/${photo}-${frame}-${width}.${type}`;
const srcSet = (photo: string, { frame, widths }: (typeof FRAMES)[number], type: string) => widths.map((w) => `${file(photo, frame, w, type)} ${w}w`).join(", ");

/** Prebuilt files instead of next/image: it can't change the crop per screen, and would encode a 4K photo while the first visitor waits. */
function Photo({ photo, alt, first, onReady }: { photo: string; alt: string; first: boolean; onReady: () => void }) {
  return (
    <>
      {first && FRAMES.map((f) => (
        <link key={f.frame} rel="preload" as="image" type="image/avif" media={f.media} imageSrcSet={srcSet(photo, f, "avif")} imageSizes={f.sizes} fetchPriority="high" />
      ))}
      <picture>
        {FRAMES.flatMap((f) => ["avif", "webp"].map((type) => (
          <source key={f.frame + type} type={`image/${type}`} media={f.media} srcSet={srcSet(photo, f, type)} sizes={f.sizes} />
        )))}
        <img src={file(photo, "land", 1920, "webp")} alt={alt} fetchPriority={first ? "high" : "low"} decoding="async" onLoad={onReady} onError={onReady} className="fh-img" />
      </picture>
    </>
  );
}
type Labels = { region: string; prev: string; next: string; pause: string; play: string; photoBy: string };

const INTERVAL = 6000;
/** Lets a control inside the search (the date panel) hold the rotation while it is open. */
export const HeroHold = createContext<(hold: boolean) => void>(() => {});
const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (cb: () => void) => { const m = matchMedia(REDUCE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const subscribeVisibility = (cb: () => void) => { document.addEventListener("visibilitychange", cb); return () => document.removeEventListener("visibilitychange", cb); };

const Chevron = ({ flip = false }: { flip?: boolean }) => (
  <svg aria-hidden="true" viewBox="0 0 8 14" className={flip ? "-scale-x-100" : undefined} fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M7 1 1 7l6 6" />
  </svg>
);

/**
 * Full-screen hero photographs: 800ms crossfade every 6s, behind stationary copy, search and controls.
 * Rotation pauses on the user's choice, while the search has focus or its date panel is open, and while the tab is hidden;
 * under reduced motion it starts paused and changes instantly. The search is passed in, so its values survive slide changes.
 */
export function HeroSlides({ slides, labels, note, copy, children }: { slides: HeroSlide[]; labels: Labels; note: string; copy: ReactNode; children: ReactNode }) {
  // The user's pause/play choice; until they make one, reduced motion means paused.
  const [choice, setChoice] = useState<boolean | null>(null);
  const reduced = useSyncExternalStore(subscribeReduce, () => matchMedia(REDUCE).matches, () => false);
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
  const [formFocus, setFormFocus] = useState(false);
  const [held, setHeld] = useState(false);
  // `active` is on screen; `target` was asked for and takes over once its photo has loaded, so a fade never shows an empty frame.
  // `seen` slides hold an image: everything asked for so far plus the next one. One state, so rapid clicks add up.
  const [{ active, target, seen }, setShow] = useState(() => ({ active: 0, target: 0, seen: new Set([0]), ready: new Set([0]) }));
  const userPaused = choice ?? reduced;
  const playing = !userPaused && !formFocus && !held && !hidden;
  const n = slides.length;
  const { credit, shade } = slides[active];

  const go = (step: number) =>
    setShow((s) => {
      const to = (s.target + step + n) % n;
      return { ...s, target: to, active: s.ready.has(to) ? to : s.active, seen: new Set(s.seen).add(to).add((to + 1) % n) };
    });
  // Loaded, or failed: a missing photo must not stop the slideshow.
  const loaded = (i: number) => setShow((s) => ({ ...s, ready: new Set(s.ready).add(i), active: i === s.target ? i : s.active }));

  // The second photo waits until the page has loaded, so it never competes with the first screen.
  useEffect(() => {
    const warm = () => setShow((s) => ({ ...s, seen: new Set(s.seen).add(1 % n) }));
    if (document.readyState === "complete") { warm(); return; }
    window.addEventListener("load", warm, { once: true });
    return () => window.removeEventListener("load", warm);
  }, [n]);

  // Restarts on every change of slide, so manual navigation resets the 6s timer.
  useEffect(() => {
    if (!playing || target !== active) return;
    const id = setTimeout(() => go(1), INTERVAL);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go only uses the state setter and n
  }, [active, target, playing, n]);

  const keys = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };
  const leaveForm = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFormFocus(false);
  };

  return (
    <div className="fh-stage" style={{ "--shade-copy": shade.copy, "--shade-foot": shade.foot, "--shade-stack": shade.stack } as CSSProperties}>
      <div id="hero-photos" role="region" aria-roledescription="carousel" aria-label={labels.region} className="fh-photos">
        {slides.map((s, i) => (
          <div
            key={s.photo}
            role="group"
            aria-roledescription="slide"
            aria-label={s.label}
            aria-hidden={i !== active}
            data-active={i === active || undefined}
            className="fh-slide"
            style={{ "--pos": s.position, "--pos-wide": s.wide, "--zoom": s.zoom ?? 1 } as CSSProperties}
          >
            {seen.has(i) && <Photo photo={s.photo} alt={s.alt} first={i === 0} onReady={() => loaded(i)} />}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="fh-scrim" />
      {copy}
      <div className="fh-form" onFocus={() => setFormFocus(true)} onBlur={leaveForm}>
        <HeroHold value={setHeld}>{children}</HeroHold>
      </div>
      <div className="fh-foot">
        <div role="group" aria-label={labels.region} className="fh-controls" onKeyDown={keys}>
          <button type="button" onClick={() => go(-1)} aria-label={labels.prev} aria-controls="hero-photos" className="fh-ctrl">
            <Chevron />
          </button>
          <p className="fh-count" aria-live={playing ? "off" : "polite"}>
            <span aria-hidden="true">{active + 1} / {slides.length}</span>
            <span className="sr-only">{slides[active].label}</span>
          </p>
          <button type="button" onClick={() => go(1)} aria-label={labels.next} aria-controls="hero-photos" className="fh-ctrl">
            <Chevron flip />
          </button>
          <button type="button" onClick={() => setChoice(!userPaused)} aria-label={userPaused ? labels.play : labels.pause} aria-controls="hero-photos" className="fh-ctrl">
            {userPaused ? (
              <svg aria-hidden="true" viewBox="0 0 12 14" fill="currentColor"><path d="M1 1v12l10-6z" /></svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 12 14" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3.5 1v12M8.5 1v12" /></svg>
            )}
          </button>
        </div>
        <p className="fh-note">
          {note}
          <span className="fh-credit">
            {credit.place && `${credit.place} · `}{labels.photoBy} <a href={credit.source} target="_blank" rel="noopener">{credit.author}</a>,{" "}
            <a href={credit.licenseUrl} target="_blank" rel="license noopener">{credit.license}</a>
          </span>
        </p>
      </div>
    </div>
  );
}
