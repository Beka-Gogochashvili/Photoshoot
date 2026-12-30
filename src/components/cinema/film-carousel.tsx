"use client";

import Image from "next/image";
import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { joinOpacity, ringPlace } from "@/components/cinema/film-place";
import { createReel, sleevePose } from "@/components/cinema/film-reel";
import { PhotoPreview, type Shown } from "@/components/cinema/photo-preview";
import { shutter } from "@/components/cinema/shutter";
import { fmt } from "@/i18n/format";

export type FilmItem = {
  slug: string;
  title: string;
  /** "City, Country" */
  place: string;
  /** Title lines printed on the sleeve, its colour, and its size in % of the sleeve's width when it is not the usual one. */
  cover: { lines: string[]; ink: string; size?: number };
  photos: { src: string; focus?: string }[];
};
export type FilmCopy = {
  region: string; prev: string; next: string; position: string; strip: string; view: string; mono: string;
  down: string; preview: string; close: string; visit: string;
};

export const frameNumber = (i: number) => String(i + 1).padStart(2, "0");

/** Width a landscape photo is drawn at to fill the upright window of a sleeve, so it stays sharp under the crop.
    On phones it is really 102vw: 99vw keeps the usual 3x phones on the 1200px file instead of the 1920px one. */
const SLEEVE_SIZES = "(max-width: 800px) min(53svh, 99vw), min(60svh, 33vw)";

/** One printed sleeve. The first paint has the lens closed; from then on film-reel.ts moves it. */
const Sleeve = memo(function Sleeve({ item, i, count, strip }: { item: FilmItem; i: number; count: number; strip: boolean }) {
  const place = ringPlace(i, 0, count);
  const { transform, zIndex, dim, base, flank } = sleevePose(place, 0);
  const { lines, ink, size } = item.cover;
  return (
    <button
      type="button"
      hidden={Math.abs(place) > 3.5}
      tabIndex={-1}
      aria-label={item.title}
      aria-pressed={false}
      data-cover={i % 3}
      className="fr-film"
      style={{ transform, zIndex, opacity: joinOpacity(place, count), "--ink": ink, "--size": size } as CSSProperties}
    >
      <Image src={item.photos[0].src} alt="" width={600} height={400} sizes={SLEEVE_SIZES} draggable={false} className="fr-photo" />
      <small>FS / {frameNumber(i)} <i>FRAME SPOT</i></small>
      <strong>{lines.join("\n")}</strong>
      <em>35 MM <i>{item.place.split(",")[0]}</i></em>
      {strip && (
        <span aria-hidden="true" className="fr-slot">
          <span className="fr-strip">
            {item.photos.slice(1, 4).map((p) => (
              <Image key={p.src} src={p.src} alt="" width={96} height={64} sizes="(max-width: 800px) 20vw, 8vw" loading="eager" draggable={false} />
            ))}
          </span>
        </span>
      )}
      <span className="fr-shade" style={{ opacity: dim }} />
      <span className="fr-gleam" style={{ opacity: 0 }} />
      <span className="fr-base" style={{ transform: base }} />
      <span className="fr-flank" style={{ transform: flank }} />
    </button>
  );
});

/**
 * Locations as printed film sleeves standing on an arc. The one in the middle slides its negatives out, then opens its photograph.
 * `children`: the lens and the search, which stand in front of the sleeves inside the same frame.
 */
export function FilmCarousel({ items, copy, children }: { items: FilmItem[]; copy: FilmCopy; children: ReactNode }) {
  const tube = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const reel = useRef<ReturnType<typeof createReel>>(null);
  const turn = useRef(0);
  const [index, setIndex] = useState(0);
  const [rest, setRest] = useState(-1);
  // The sleeves that carry their negatives: the one in the middle, and the one before it while its strip slides back in.
  const [strips, setStrips] = useState<number[]>([]);
  const [shown, setShown] = useState<Shown>({ i: 0, ratio: 1.5 });
  const [mono, setMono] = useState(false);

  useEffect(() => {
    if (items.length === 0) return;
    const load = (i: number) => setStrips((s) => (s[0] === i ? s : [i, ...s].slice(0, 2)));
    const r = (reel.current = createReel(tube.current!, dialog.current!, {
      offset: turn.current,
      inks: items.map((item) => item.cover.ink),
      onIndex: setIndex,
      onRest: (i) => { setRest(i); load(i); },
      onPrint: load,
      // At once, so the photograph is on its way before the shutter has closed.
      onOpen: (i, photo) => flushSync(() => setShown({ i, ratio: photo.naturalWidth / photo.naturalHeight || 1.5, small: photo.currentSrc })),
    }));
    return () => { turn.current = r.destroy(); };
  }, [items]);

  // Played from here: a new element for every name would make the browser check the styles of the whole hero again.
  useLayoutEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) name.current?.animate([{ opacity: 0, translate: "0 9px", offset: 0 }], { duration: 270, easing: "ease" });
  }, [index]);

  // The shutter hides the jump, instead of a long scroll past everything in between.
  const toCollections = (e: MouseEvent) => {
    const section = document.getElementById("collections");
    if (!section || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    void shutter.capture(() => {
      if (location.hash !== "#collections") history.pushState(null, "", "#collections");
      section.scrollIntoView({ behavior: "instant", block: "start" });
      section.tabIndex = -1;
      section.focus({ preventScroll: true });
    });
  };

  const item = items[index] ?? items[0];
  return (
    <>
      <div ref={tube} data-mono={mono || undefined} className="fr-tube">
        <div data-fan="" role="group" aria-label={copy.region} inert className="fr-fan" style={{ opacity: 0 }}>
          {items.map((it, i) => <Sleeve key={it.slug} item={it} i={i} count={items.length} strip={strips.includes(i) && it.photos.length > 1} />)}
        </div>
        {children}
        {item && (
          <button type="button" aria-haspopup="dialog" inert onClick={() => reel.current?.openPreview()} className="fr-control fr-place" style={{ opacity: 0 }}>
            <span ref={name} className="fr-name">
              {item.title}
              <span className="fr-city">{item.place}</span>
            </span>
          </button>
        )}
      </div>
      <div data-veil="" className="fr-veil" />
      {item && (
        <>
          <button type="button" aria-pressed={mono} title={copy.mono} onClick={() => setMono(!mono)} className="fr-control fr-mono">B&amp;W [{mono ? "ON" : "OFF"}]</button>
          <a href="#collections" aria-label={copy.down} onClick={toCollections} className="fr-control fr-down">↓</a>
          <div className="fr-control fr-count">
            <span>{frameNumber(index)} / {frameNumber(items.length - 1)} </span>
            {items.length > 1 && (
              <>
                <button type="button" aria-label={copy.prev} onClick={() => reel.current?.go(-1)}>‹</button>
                <button type="button" aria-label={copy.next} onClick={() => reel.current?.go(1)}>›</button>
              </>
            )}
          </div>
          <p aria-live="polite" className="sr-only">{items[rest] && fmt(copy.position, { n: rest + 1, total: items.length, title: items[rest].title })}</p>
          <span hidden aria-hidden="true" data-strip={`[ ${copy.strip} ]`} data-view={`[ ${copy.view} ]`} className="fr-tag" />
          <PhotoPreview ref={dialog} item={items[shown.i] ?? item} shown={shown} mono={mono} copy={copy} />
        </>
      )}
    </>
  );
}
