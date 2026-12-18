"use client";

import Image from "next/image";
import { createContext, useEffect, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";

export type HeroSlide = { src: string; alt: string; position: string; mobile: string; label: string };
type Labels = { region: string; prev: string; next: string; pause: string; play: string };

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
  // Current slide, and the slides that may hold an image: everything shown so far plus the next one,
  // so it loads before it fades in and a slide fading out keeps its image. One state, so rapid clicks add up.
  const [{ active, seen }, setShow] = useState(() => ({ active: 0, seen: new Set([0, 1 % slides.length]) }));
  const userPaused = choice ?? reduced;
  const playing = !userPaused && !formFocus && !held && !hidden;
  const n = slides.length;

  const go = (step: number) =>
    setShow((s) => {
      const to = (s.active + step + n) % n;
      return { active: to, seen: new Set(s.seen).add(to).add((to + 1) % n) };
    });

  // Restarts on every change of slide, so manual navigation resets the 6s timer.
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => go(1), INTERVAL);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go only uses the state setter and n
  }, [active, playing, n]);

  const keys = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };
  const leaveForm = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFormFocus(false);
  };

  return (
    <div className="fh-stage">
      <div id="hero-photos" role="region" aria-roledescription="carousel" aria-label={labels.region} className="fh-photos">
        {slides.map((s, i) => (
          <div
            key={s.src}
            role="group"
            aria-roledescription="slide"
            aria-label={s.label}
            aria-hidden={i !== active}
            data-active={i === active || undefined}
            className="fh-slide"
            style={{ "--pos": s.position, "--pos-m": s.mobile } as CSSProperties}
          >
            {seen.has(i) && (
              <Image src={s.src} alt={s.alt} fill preload={i === 0} loading={i === 0 ? undefined : "eager"} sizes="100vw" quality={80} className="fh-img" />
            )}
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
        <p className="fh-note">{note}</p>
      </div>
    </div>
  );
}
