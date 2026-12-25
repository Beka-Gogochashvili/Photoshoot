"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type PointerEvent } from "react";
import { fmt } from "@/i18n/format";
import { glassLight } from "./glass";

type Labels = { prev: string; next: string; photoOf: string };

const Chevron = ({ dir }: { dir: "prev" | "next" }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={dir === "prev" ? "M14.5 6l-6 6 6 6" : "M9.5 6l6 6-6 6"} />
  </svg>
);

/**
 * A listing card's photos: the cover first, glass arrows and dots on hover, keyboard focus and touch, swipe on touch.
 * Only photos the visitor reaches (plus the next one, once they show interest) are loaded. No autoplay.
 * A photo appears once it has loaded, so a slow one never leaves a blank frame; only the last one asked for counts.
 * The photo itself links to the listing; controls never navigate.
 */
export function CardPhotos({ photos, href, sizes, preload, labels }: {
  photos: { url: string; alt: string }[];
  href: string;
  sizes: string;
  preload?: boolean;
  labels: Labels;
}) {
  const total = photos.length;
  // `target` was asked for, `index` is on screen: it follows once its photo has loaded.
  const [{ index, target }, setShow] = useState({ index: 0, target: 0, ready: [0] });
  const [loaded, setLoaded] = useState<number[]>([0]);
  const [browsing, setBrowsing] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const load = (...is: number[]) => setLoaded((l) => (is.every((i) => l.includes(i)) ? l : [...new Set([...l, ...is])]));
  const go = (step: 1 | -1) => {
    const next = (target + step + total) % total;
    setShow((s) => ({ ...s, target: next, index: s.ready.includes(next) ? next : s.index }));
    setBrowsing(true);
    load(next, (next + step + total) % total);
  };
  // Loaded, or failed: a missing photo must not stop the browsing.
  const arrived = (i: number) => setShow((s) => ({ ...s, ready: [...s.ready, i], index: i === s.target ? i : s.index }));
  // Hover or focus shows interest: fetch the next photo so the first step is instant.
  const warm = () => total > 1 && load(1);

  const down = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    start.current = { x: e.clientX, y: e.clientY };
    swiped.current = false;
    warm();
  };
  const up = (e: PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || total < 2) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) {
      swiped.current = true;
      go(dx < 0 ? 1 : -1);
    }
  };

  return (
    <div className="ds-media" onPointerEnter={warm} onFocus={warm} onPointerDown={down} onPointerUp={up} onPointerCancel={() => (start.current = null)}>
      {/* Duplicate of the title link for pointer users; hidden from the keyboard and screen readers. */}
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        draggable={false}
        className="ds-media-link"
        onClick={(e) => {
          if (swiped.current) e.preventDefault();
          swiped.current = false;
        }}
      >
        {photos.map((p, i) =>
          loaded.includes(i) ? (
            <Image
              key={p.url}
              src={p.url}
              alt={i === index ? p.alt : ""}
              fill
              sizes={sizes}
              preload={preload && i === 0}
              fetchPriority={preload && i === 0 ? "high" : undefined}
              onLoad={() => arrived(i)}
              onError={() => arrived(i)}
              draggable={false}
              className="ds-media-img"
              data-on={i === index || undefined}
            />
          ) : null,
        )}
      </Link>
      {total > 1 && (
        <>
          <button type="button" aria-label={labels.prev} onClick={() => go(-1)} {...glassLight} className="glass ds-media-btn ds-media-prev"><Chevron dir="prev" /></button>
          <button type="button" aria-label={labels.next} onClick={() => go(1)} {...glassLight} className="glass ds-media-btn ds-media-next"><Chevron dir="next" /></button>
          <span aria-hidden="true" className="ds-dots">
            {photos.map((p, i) => <span key={p.url} className="ds-dot-mark" data-on={i === index || undefined} />)}
          </span>
          <span className="sr-only" aria-live="polite">{browsing ? fmt(labels.photoOf, { n: index + 1, total }) : ""}</span>
        </>
      )}
    </div>
  );
}
