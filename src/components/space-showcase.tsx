"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type WheelEvent } from "react";
import { fmt } from "@/i18n/format";

export type ShowcasePhoto = { url: string; alt: string; caption?: string };
type Copy = {
  photos: string; photoOf: string; prev: string; next: string; viewAll: string; gallery: string;
  viewGallery: string; openPhoto: string; close: string;
};

const Chevron = ({ dir }: { dir: "prev" | "next" }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="sd-chev-icon" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
    <path d={dir === "prev" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
);
const ArrowSmall = () => (
  <svg aria-hidden="true" viewBox="0 0 14 10" className="sd-link-arrow" fill="none" stroke="currentColor" strokeWidth="1.2">
    <path d="M0 5h12.5M8.5 1l4 4-4 4" />
  </svg>
);

/** Horizontal swipe (pointer) and trackpad (wheel) gestures that step a carousel; vertical scrolling is left alone. */
function useSwipe(step: (s: 1 | -1) => void) {
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);
  const wheelLock = useRef(0);
  return {
    /** True if this click came from a pointer that just swiped (so it is ignored). Keyboard clicks (detail 0) never are. */
    wasSwipe: (clickDetail: number) => clickDetail > 0 && swiped.current,
    handlers: {
      onPointerDown: (e: PointerEvent) => { startX.current = e.clientX; swiped.current = false; },
      onPointerUp: (e: PointerEvent) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 40) { swiped.current = true; step(dx < 0 ? 1 : -1); }
      },
      onWheel: (e: WheelEvent) => {
        // One step per horizontal trackpad gesture; mostly-vertical wheel input scrolls the page as usual.
        if (Math.abs(e.deltaX) < 24 || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5) return;
        if (e.timeStamp < wheelLock.current) return;
        wheelLock.current = e.timeStamp + 550;
        step(e.deltaX > 0 ? 1 : -1);
      },
    },
  };
}

/** Filmstrip curve: how far a frame leans toward the photo, as a share of its width, at 0, 1, 2 and 3+ frames from the strip's centre. */
const CURVE = [0.22, 0.11, 0.045, 0];
const curveAt = (d: number) => (d >= 3 ? 0 : CURVE[Math.floor(d)] + (CURVE[Math.floor(d) + 1] - CURVE[Math.floor(d)]) * (d % 1));
/** The strip runs down the side from tablet up and along the bottom on phones (matches the CSS breakpoint). */
const filmVertical = () => matchMedia("(min-width: 768px)").matches;

const arrowKeys = (e: KeyboardEvent, step: (s: 1 | -1) => void) => {
  if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
};

/**
 * Detail page media: panoramic carousel with side glimpses, the portrait gallery row,
 * and one lightbox both open. Works with however many photos the listing has.
 */
export function SpaceShowcase({ name, place, photos, gallery, price, capacity, summary, note, copy }: {
  name: string;
  /** "District, City" under the photo in the viewer. */
  place: string;
  photos: ShowcasePhoto[];
  /** Indexes into `photos` for the gallery row (up to four, never padded). */
  gallery: number[];
  price: string;
  capacity: string;
  summary: string;
  note?: string;
  copy: Copy;
}) {
  const total = photos.length;
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<"next" | "prev" | null>(null);
  const [box, setBox] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const film = useRef({ x: 0, v: 0, raf: 0, last: 0, prev: null as number | null });
  const wrap = (i: number) => (i + total) % total;
  const go = (step: 1 | -1) => {
    if (total < 2) return;
    setDir(step === 1 ? "next" : "prev");
    setIndex((i) => wrap(i + step));
  };
  const boxStep = (s: 1 | -1) => setBox((b) => (b === null ? b : wrap(b + s)));
  const carousel = useSwipe(go);
  const viewer = useSwipe(boxStep);

  const open = (i: number, from: HTMLElement) => {
    opener.current = from;
    setBox(i);
  };
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (box !== null && !d.open) d.showModal();
    if (box === null && d.open) d.close();
  }, [box]);
  // Filmstrip curve: every scroll frame, each frame leans toward the photo by its distance from the strip's centre,
  // so the arc moves continuously while the strip scrolls (by spring, wheel, touch or keyboard).
  const isOpen = box !== null;
  useEffect(() => {
    const s = strip.current;
    if (!isOpen || !s) return;
    const st = film.current;
    const frames = Array.from(s.querySelectorAll<HTMLElement>(".sd-film-frame"));
    const curve = () => {
      const v = filmVertical();
      const view = v ? s.scrollTop + s.clientHeight / 2 : s.scrollLeft + s.clientWidth / 2;
      for (const f of frames) {
        const size = v ? f.offsetHeight : f.offsetWidth;
        const d = Math.abs((v ? f.offsetTop : f.offsetLeft) + size / 2 - view) / (size + 6);
        const lean = curveAt(d) * (v ? f.offsetWidth : f.offsetHeight);
        f.style.transform = v ? `translateX(${lean}px)` : `translateY(${-lean}px)`;
      }
    };
    // Manual scrolling takes over from the spring.
    const stop = () => { cancelAnimationFrame(st.raf); st.raf = 0; st.v = 0; };
    curve();
    s.addEventListener("scroll", curve, { passive: true });
    s.addEventListener("wheel", stop, { passive: true });
    s.addEventListener("touchstart", stop, { passive: true });
    const ro = new ResizeObserver(curve);
    ro.observe(s);
    return () => {
      stop();
      st.prev = null;
      s.removeEventListener("scroll", curve);
      s.removeEventListener("wheel", stop);
      s.removeEventListener("touchstart", stop);
      ro.disconnect();
    };
  }, [isOpen]);
  // Centre the active frame with a critically damped spring (~0.7s). A new choice mid-flight retargets
  // from the current position and speed, so rapid clicks never queue or jump. Opening and reduced motion snap.
  useEffect(() => {
    const s = strip.current;
    const st = film.current;
    const f = box === null ? undefined : s?.querySelectorAll<HTMLElement>(".sd-film-frame")[box];
    if (!s || !f) return;
    const v = filmVertical();
    const max = v ? s.scrollHeight - s.clientHeight : s.scrollWidth - s.clientWidth;
    const target = Math.min(max, Math.max(0, v ? f.offsetTop + f.offsetHeight / 2 - s.clientHeight / 2 : f.offsetLeft + f.offsetWidth / 2 - s.clientWidth / 2));
    const set = (x: number) => { if (v) s.scrollTop = x; else s.scrollLeft = x; };
    const snap = st.prev === null || matchMedia("(prefers-reduced-motion: reduce)").matches;
    st.prev = box;
    cancelAnimationFrame(st.raf);
    if (snap) { set(target); st.v = 0; return; }
    if (!st.raf) st.x = v ? s.scrollTop : s.scrollLeft;
    st.last = performance.now();
    const w = 9;
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - st.last) / 1000);
      st.last = now;
      st.v += (-w * w * (st.x - target) - 2 * w * st.v) * dt;
      st.x += st.v * dt;
      if (Math.abs(st.x - target) < 0.5 && Math.abs(st.v) < 10) { set(target); st.v = 0; st.raf = 0; return; }
      set(st.x);
      st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }, [box]);

  /** Side glimpse of the previous or next photo: clicking it moves there (the chevrons and keys do the same). */
  const peek = (i: number, role: "prev" | "next") => (
    <div
      className={`sd-slide sd-slide-${role}`}
      aria-hidden="true"
      onClick={(e) => { if (!carousel.wasSwipe(e.detail)) go(role === "next" ? 1 : -1); }}
    >
      <Image src={photos[i].url} alt="" fill sizes="12vw" className="object-cover" />
    </div>
  );

  return (
    <>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={fmt(copy.photos, { name })}
        tabIndex={0}
        onKeyDown={(e) => arrowKeys(e, go)}
        {...carousel.handlers}
        className="sd-carousel"
      >
        <div key={index} className="sd-track" data-dir={dir ?? undefined}>
          {total > 1 && peek(wrap(index - 1), "prev")}
          <div className="sd-slide sd-slide-current">
            <button
              type="button"
              aria-label={fmt(copy.openPhoto, { name: photos[index].caption ?? photos[index].alt })}
              onClick={(e) => { if (!carousel.wasSwipe(e.detail)) open(index, e.currentTarget); }}
              className="sd-slide-open"
            >
              <Image src={photos[index].url} alt={photos[index].alt} fill preload={index === 0} sizes="(min-width: 1024px) 81vw, 88vw" className="object-cover" />
            </button>
            <p className="sd-on-photo sd-on-photo-l">{price}</p>
            <p className="sd-on-photo sd-on-photo-r">{capacity}</p>
          </div>
          {total > 1 && peek(wrap(index + 1), "next")}
        </div>
        {total > 1 && (
          <>
            <button type="button" aria-label={copy.prev} onClick={() => go(-1)} className="sd-chev sd-chev-prev"><Chevron dir="prev" /></button>
            <button type="button" aria-label={copy.next} onClick={() => go(1)} className="sd-chev sd-chev-next"><Chevron dir="next" /></button>
          </>
        )}
      </div>

      <div className="sd-under">
        {total > 1 && (
          <p className="sd-counter" aria-live="polite" aria-label={fmt(copy.photoOf, { n: index + 1, total })}>{index + 1} / {total}</p>
        )}
        <div className="sd-desc-row">
          <div>
            <p className="sd-desc">{summary}</p>
            {note && <p className="sd-note">{note}</p>}
          </div>
          <button type="button" onClick={(e) => open(index, e.currentTarget)} className="sd-link">
            {copy.viewAll}<ArrowSmall />
          </button>
        </div>
      </div>

      {gallery.length > 0 && (
        <section aria-labelledby="sd-gallery-title" className="sd-gallery">
          <h2 id="sd-gallery-title" className="sd-h2">{copy.gallery}</h2>
          <PortraitRow copy={copy}>
            {gallery.map((i) => (
              <li key={photos[i].url}>
                <button type="button" onClick={(e) => open(i, e.currentTarget)} aria-label={fmt(copy.openPhoto, { name: photos[i].caption ?? photos[i].alt })} className="sd-portrait">
                  <span className="sd-portrait-img">
                    <Image src={photos[i].url} alt={photos[i].alt} fill sizes="(min-width: 1024px) 23vw, 62vw" className="object-cover" />
                  </span>
                  {photos[i].caption && <span className="sd-caption">{photos[i].caption}</span>}
                </button>
              </li>
            ))}
          </PortraitRow>
          <button type="button" onClick={(e) => open(gallery[0] ?? 0, e.currentTarget)} className="sd-link sd-link-end">
            {copy.viewGallery}<ArrowSmall />
          </button>
        </section>
      )}

      <dialog
        ref={dialog}
        aria-label={fmt(copy.photos, { name })}
        className="sd-lightbox"
        onClose={() => { setBox(null); opener.current?.focus({ preventScroll: true }); }}
        onKeyDown={(e) => arrowKeys(e, boxStep)}
      >
        {box !== null && (
          <div className="sd-lb-inner" data-film={total > 1 ? "" : undefined}>
            <div className="sd-lb-top">
              <p className="sd-lb-brand font-hero" aria-hidden="true">FrameSpot</p>
              <p className="sd-lb-count" aria-live="polite">
                <span aria-hidden="true">{box + 1} / {total}</span>
                <span className="sr-only">{fmt(copy.photoOf, { n: box + 1, total })}{photos[box].caption && ` · ${photos[box].caption}`}</span>
              </p>
              <button type="button" onClick={() => setBox(null)} aria-label={copy.close} className="sd-lb-close">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"><path d="M5 5l14 14M19 5L5 19" /></svg>
              </button>
            </div>
            <div className="sd-lb-stage" {...viewer.handlers} onClick={(e) => { if (e.target === e.currentTarget) setBox(null); }}>
              <span key={box} className="sd-lb-img">
                <Image src={photos[box].url} alt={photos[box].alt} fill sizes="100vw" className="object-contain" />
              </span>
              {total > 1 && (
                <>
                  <button type="button" aria-label={copy.prev} onClick={() => boxStep(-1)} className="sd-chev sd-lb-prev"><Chevron dir="prev" /></button>
                  <button type="button" aria-label={copy.next} onClick={() => boxStep(1)} className="sd-chev sd-lb-next"><Chevron dir="next" /></button>
                </>
              )}
            </div>
            <div className="sd-lb-caption">
              <p className="sd-lb-name font-hero">{name}</p>
              <p className="sd-lb-place">{place}</p>
            </div>
            {total > 1 && (
              <div ref={strip} className="sd-film" role="group" aria-label={fmt(copy.photos, { name })}>
                <div className="sd-film-track">
                  {photos.map((p, i) => (
                    <button
                      key={p.url}
                      type="button"
                      aria-label={fmt(copy.photoOf, { n: i + 1, total })}
                      aria-current={i === box ? "true" : undefined}
                      onClick={() => setBox(i)}
                      className="sd-film-frame"
                    >
                      <span className="sd-film-img">
                        <Image src={p.url} alt="" fill sizes="180px" className="object-cover" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}

/** The portrait row. On narrow screens it scrolls sideways; chevrons appear only while it overflows. */
function PortraitRow({ copy, children }: { copy: Copy; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  useEffect(() => {
    const r = row.current;
    if (!r) return;
    const measure = () => setEdges({ start: r.scrollLeft < 4, end: r.scrollLeft + r.clientWidth > r.scrollWidth - 4 });
    measure();
    r.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(r);
    return () => { r.removeEventListener("scroll", measure); ro.disconnect(); };
  }, []);
  const by = (s: 1 | -1) => {
    const r = row.current;
    const item = r?.querySelector("li");
    if (!r || !item) return;
    r.scrollBy({ left: s * (item.clientWidth + 8), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <div className="sd-portraits-wrap">
      <ul ref={row} className="sd-portraits">{children}</ul>
      {!edges.start && <button type="button" aria-label={copy.prev} onClick={() => by(-1)} className="sd-chev sd-row-prev"><Chevron dir="prev" /></button>}
      {!edges.end && <button type="button" aria-label={copy.next} onClick={() => by(1)} className="sd-chev sd-row-next"><Chevron dir="next" /></button>}
    </div>
  );
}
