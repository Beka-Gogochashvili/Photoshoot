"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type TouchEvent } from "react";

export type HeroSlide = { photo: string; alt: string; label: string };

/** Length of the crossfade. The same time stands in hero.css. */
const FADE = 720;
const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (changed: () => void) => {
  const query = matchMedia(REDUCE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** The three framings of each photo, one per screen shape. The photo covers the screen; `sizes` says how wide it is drawn for that.
 *  Phones say 0.72 of it: their screens have three dots per pixel, more than an eye can tell apart, and the photo arrives sooner. */
const FRAMES = [
  { frame: "phone", media: "(orientation: portrait) and (max-width: 767px)", widths: [480, 750, 960, 1280], sizes: "max(72vw, 36vh)" },
  { frame: "tablet", media: "(orientation: portrait) and (min-width: 768px)", widths: [768, 1152, 1536, 2048], sizes: "max(100vw, 75vh)" },
  { frame: "land", media: "(orientation: landscape)", widths: [1280, 1920, 2560, 3840], sizes: "max(100vw, 150vh)" },
];
const file = (photo: string, frame: string, width: number, type: string) => `/images/hero/v5/${photo}-${frame}-${width}.${type}`;
const srcSet = (photo: string, { frame, widths }: (typeof FRAMES)[number], type: string) => widths.map((w) => `${file(photo, frame, w, type)} ${w}w`).join(", ");

type Show = { target: number; shown: number; seen: number[] };
/** Photo `i` may load. */
const withLoaded = (i: number) => (s: Show): Show => (s.seen.includes(i) ? s : { ...s, seen: [...s.seen, i] });
/** Photo `i` loads and is shown as soon as it is ready. */
const withTarget = (i: number) => (s: Show): Show => ({ ...withLoaded(i)(s), target: i });

/** Ready-made files instead of next/image, which can't change the crop per screen and would encode a 4K photo while the first visitor waits. */
function Photo({ photo, alt, first }: { photo: string; alt: string; first: boolean }) {
  return (
    <>
      {first && FRAMES.map((f) => (
        <link key={f.frame} rel="preload" as="image" type="image/avif" media={f.media} imageSrcSet={srcSet(photo, f, "avif")} imageSizes={f.sizes} fetchPriority="high" />
      ))}
      <picture>
        {FRAMES.flatMap((f) => ["avif", "webp"].map((type) => (
          <source key={f.frame + type} type={`image/${type}`} media={f.media} srcSet={srcSet(photo, f, type)} sizes={f.sizes} />
        )))}
        <img src={file(photo, "land", 1920, "webp")} alt={alt} fetchPriority={first ? "high" : "low"} decoding="async" className="ph-img" />
      </picture>
    </>
  );
}

/**
 * Fullscreen photographs that change by themselves. The clock is the CSS fill of the current dot: when it is full, the next
 * photo comes. So whatever pauses that animation pauses the show; hero.css does so while the search, its date panel or a dialog is in use.
 */
export function HeroSlides({ slides, copy, children }: { slides: HeroSlide[]; copy: { label: string; pause: string; play: string }; children: ReactNode }) {
  const n = slides.length;
  // `target` is the chosen photo, `shown` the one on screen: it follows once the photo is ready and the last fade is over.
  const [{ target, shown, seen }, set] = useState<Show>({ target: 0, shown: 0, seen: [0] });
  const [away, setAway] = useState(false);
  const [glitch, setGlitch] = useState(0);
  // The visitor's own choice; until they make one, reduced motion means stopped.
  const [choice, setChoice] = useState<boolean | null>(null);
  const reduced = useSyncExternalStore(subscribeReduce, () => matchMedia(REDUCE).matches, () => false);
  const stopped = choice ?? reduced;
  const photos = useRef<HTMLDivElement>(null);
  const fadeEnds = useRef(0);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const pick = (i: number) => {
    set(withTarget(i));
    setGlitch((g) => g + 1);
  };

  useEffect(() => {
    if (target === shown) return;
    let current = true;
    const wait = setTimeout(async () => {
      const img = photos.current!.children[target].querySelector("img")!;
      await img.decode().catch(() => {});
      if (!current) return;
      if (!img.naturalWidth) return set(withTarget((target + 1) % n)); // a missing photo must not stop the show
      fadeEnds.current = performance.now() + FADE;
      set((s) => ({ ...s, shown: target }));
    }, fadeEnds.current - performance.now());
    return () => { current = false; clearTimeout(wait); };
  }, [target, shown, n]);

  // The next photo loads when it can't get in the way of the page or of a fade.
  useEffect(() => {
    let timer = 0;
    const later = () => { timer = window.setTimeout(() => set(withLoaded((shown + 1) % n)), 1000); };
    if (document.readyState === "complete") later();
    else addEventListener("load", later);
    return () => { removeEventListener("load", later); clearTimeout(timer); };
  }, [shown, n]);

  useEffect(() => {
    let onScreen = true;
    const update = () => setAway(!onScreen || document.hidden);
    const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); });
    observer.observe(photos.current!);
    document.addEventListener("visibilitychange", update);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);

  // Sideways swipes. The browser keeps up-and-down ones for scrolling (touch-action in hero.css).
  const swipe = {
    onTouchStart: (e: TouchEvent) => {
      const free = e.touches.length === 1 && !(e.target as Element).closest("form, button, dialog, .ch-dt");
      touch.current = free ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    },
    onTouchEnd: (e: TouchEvent) => {
      if (!touch.current) return;
      const x = touch.current.x - e.changedTouches[0].clientX;
      const y = touch.current.y - e.changedTouches[0].clientY;
      touch.current = null;
      if (Math.abs(x) > Math.max(45, Math.abs(y) * 1.6)) pick((target + Math.sign(x) + n) % n);
    },
  };

  return (
    <div className="ph-stage" {...swipe}>
      <div ref={photos} className="ph-photos">
        {slides.map((s, i) => (
          <div key={s.photo} aria-hidden={i !== shown} data-on={i === shown || undefined} className="ph-photo">
            {seen.includes(i) && <Photo photo={s.photo} alt={s.alt} first={i === 0} />}
          </div>
        ))}
      </div>
      {glitch > 0 && <span key={glitch} aria-hidden="true" onAnimationEnd={(e) => e.target === e.currentTarget && setGlitch(0)} className="ph-glitch" />}
      {children}
      <div role="group" aria-label={copy.label} data-paused={stopped || away || undefined} className="ph-dots">
        {slides.map((s, i) => (
          // The current dot has no other photo to go to, so it stops and starts the show.
          <button
            key={s.photo}
            type="button"
            aria-label={i === target ? `${s.label}. ${stopped ? copy.play : copy.pause}` : s.label}
            aria-current={i === target || undefined}
            data-run={(i === target && i === shown) || undefined}
            onClick={() => (i === target ? setChoice(!stopped) : pick(i))}
            onAnimationEnd={() => set(withTarget((i + 1) % n))}
          >
            <i />
          </button>
        ))}
      </div>
    </div>
  );
}
