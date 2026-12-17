"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { fmt } from "@/i18n/format";

export type ShowcasePhoto = { url: string; alt: string; caption?: string };
type Copy = {
  photos: string; photoOf: string; prev: string; next: string; viewAll: string; gallery: string;
  viewGallery: string; openPhoto: string; close: string;
};

const ArrowLine = ({ flip = false }: { flip?: boolean }) => (
  <svg aria-hidden="true" viewBox="0 0 26 14" className={`sd-arrow ${flip ? "-scale-x-100" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.2">
    <path d="M25 7H1M7 1 1 7l6 6" />
  </svg>
);
const ArrowSmall = () => (
  <svg aria-hidden="true" viewBox="0 0 14 10" className="sd-link-arrow" fill="none" stroke="currentColor" strokeWidth="1.2">
    <path d="M0 5h12.5M8.5 1l4 4-4 4" />
  </svg>
);

/**
 * Detail page media: panoramic carousel with side glimpses, the portrait gallery row,
 * and one lightbox both open. Works with however many photos the listing has.
 */
export function SpaceShowcase({ name, photos, gallery, price, capacity, summary, note, copy }: {
  name: string;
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
  const startX = useRef<number | null>(null);
  const wrap = (i: number) => (i + total) % total;
  const go = (step: 1 | -1) => {
    if (total < 2) return;
    setDir(step === 1 ? "next" : "prev");
    setIndex((i) => wrap(i + step));
  };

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

  const keys = (e: KeyboardEvent, step: (s: 1 | -1) => void) => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  };
  const swipeStart = (e: PointerEvent) => { startX.current = e.clientX; };
  const swipeEnd = (e: PointerEvent, step: (s: 1 | -1) => void) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  };
  const boxStep = (s: 1 | -1) => setBox((b) => (b === null ? b : wrap(b + s)));

  /** Side glimpse of the previous or next photo (decorative; the counter and arrows carry the meaning). */
  const peek = (i: number, role: "prev" | "next") => (
    <div className={`sd-slide sd-slide-${role}`} aria-hidden="true">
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
        onKeyDown={(e) => keys(e, go)}
        onPointerDown={swipeStart}
        onPointerUp={(e) => swipeEnd(e, go)}
        className="sd-carousel"
      >
        <div key={index} className="sd-track" data-dir={dir ?? undefined}>
          {total > 1 && peek(wrap(index - 1), "prev")}
          <div className="sd-slide sd-slide-current">
            <Image src={photos[index].url} alt={photos[index].alt} fill preload={index === 0} sizes="(min-width: 1024px) 81vw, 88vw" className="object-cover" />
            <p className="sd-on-photo sd-on-photo-l">{price}</p>
            <p className="sd-on-photo sd-on-photo-r">{capacity}</p>
          </div>
          {total > 1 && peek(wrap(index + 1), "next")}
        </div>
      </div>

      <div className="sd-under">
        {total > 1 && (
          <div className="sd-controls">
            <button type="button" aria-label={copy.prev} onClick={() => go(-1)} className="sd-ctrl"><ArrowLine /></button>
            <p className="sd-counter" aria-live="polite" aria-label={fmt(copy.photoOf, { n: index + 1, total })}>{index + 1} / {total}</p>
            <button type="button" aria-label={copy.next} onClick={() => go(1)} className="sd-ctrl"><ArrowLine flip /></button>
          </div>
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
          <ul className="sd-portraits">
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
          </ul>
          <button type="button" onClick={(e) => open(0, e.currentTarget)} className="sd-link sd-link-end">
            {copy.viewGallery}<ArrowSmall />
          </button>
        </section>
      )}

      <dialog
        ref={dialog}
        aria-label={fmt(copy.photos, { name })}
        className="sd-lightbox"
        onClose={() => { setBox(null); opener.current?.focus(); }}
        onClick={(e) => { if (e.target === e.currentTarget) setBox(null); }}
        onKeyDown={(e) => keys(e, boxStep)}
      >
        {box !== null && (
          <div className="sd-lb-inner" onPointerDown={swipeStart} onPointerUp={(e) => swipeEnd(e, boxStep)}>
            <button type="button" onClick={() => setBox(null)} className="sd-lb-close">{copy.close}</button>
            <figure className="sd-lb-figure">
              <span className="sd-lb-img">
                <Image src={photos[box].url} alt={photos[box].alt} fill sizes="100vw" className="object-contain" />
              </span>
              <figcaption className="sd-lb-caption">
                <span aria-live="polite">{fmt(copy.photoOf, { n: box + 1, total })}</span>
                {photos[box].caption && <span> · {photos[box].caption}</span>}
              </figcaption>
            </figure>
            {total > 1 && (
              <>
                <button type="button" aria-label={copy.prev} onClick={() => boxStep(-1)} className="sd-lb-nav sd-lb-prev"><ArrowLine /></button>
                <button type="button" aria-label={copy.next} onClick={() => boxStep(1)} className="sd-lb-nav sd-lb-next"><ArrowLine flip /></button>
              </>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
