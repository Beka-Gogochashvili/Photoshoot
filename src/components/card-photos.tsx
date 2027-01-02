"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { fmt } from "@/i18n/format";

type Labels = { prev: string; next: string; photoOf: string };

const Chevron = ({ dir }: { dir: "prev" | "next" }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={dir === "prev" ? "M14.5 6l-6 6 6 6" : "M9.5 6l6 6-6 6"} />
  </svg>
);

/** Hovering shows the next photo after the first pause, then one every step. */
const FIRST_MS = 600;
const STEP_MS = 1200;
const SETTLE_MS = 220;
const canPreview = () => matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A listing card's photos, the cover first. With a mouse they change by themselves while the pointer stays on them and the cover comes
 * back when it leaves; the arrows take over. On touch the photo follows the finger. Only photos the visitor reaches (plus the next one,
 * once they show interest) are loaded. A photo appears once it has loaded, so a slow one never leaves a blank frame.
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
  const [{ index, target, ready }, setShow] = useState({ index: 0, target: 0, ready: [0] });
  const [loaded, setLoaded] = useState<number[]>([0]);
  const [browsing, setBrowsing] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const media = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);
  const swiped = useRef(false);
  const at = (step: number) => (target + step + total) % total;

  const load = (...is: number[]) => setLoaded((l) => (is.every((i) => l.includes(i)) ? l : [...new Set([...l, ...is])]));
  const show = (next: number) => setShow((s) => ({ ...s, target: next, index: s.ready.includes(next) ? next : s.index }));
  const go = (step: 1 | -1) => {
    setPreviewing(false);
    setBrowsing(true);
    show(at(step));
    load(at(step), at(2 * step));
  };
  // Loaded, or failed: a missing photo must not stop the browsing.
  const arrived = (i: number) => setShow((s) => ({ ...s, ready: [...s.ready, i], index: i === s.target ? i : s.index }));
  // Hover or focus shows interest: fetch the next photo so the first step is instant.
  const warm = () => total > 1 && load(at(1));

  const nextReady = ready.includes((index + 1) % total);
  useEffect(() => {
    if (!previewing || !nextReady) return;
    const timer = setTimeout(() => {
      const next = (index + 1) % total;
      setShow((s) => ({ ...s, target: next, index: next }));
      setLoaded((l) => [...new Set([...l, (next + 1) % total])]);
    }, index ? STEP_MS : FIRST_MS);
    return () => clearTimeout(timer);
  }, [previewing, nextReady, index, total]);
  useEffect(() => () => clearTimeout(settling.current), []);

  const enter = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    warm();
    if (total > 1 && !browsing && canPreview()) setPreviewing(true);
  };
  const leave = () => {
    if (!previewing) return;
    setPreviewing(false);
    show(0);
  };

  /** Where the finger has the photo; `side` is the neighbour that comes in. */
  const drag = (dx: number, side: "next" | "prev", settle = false) => {
    const el = media.current!;
    el.style.setProperty("--dx", `${dx}px`);
    el.dataset.drag = side;
    el.toggleAttribute("data-settle", settle);
  };
  const rest = () => {
    const el = media.current;
    if (!el) return;
    delete el.dataset.drag;
    el.removeAttribute("data-settle");
  };
  const down = (e: PointerEvent) => {
    swiped.current = false;
    if (e.pointerType === "mouse" || total < 2 || media.current!.hasAttribute("data-settle")) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    warm();
  };
  const move = (e: PointerEvent) => {
    const s = start.current;
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x;
    if (!swiped.current && Math.abs(dx) < 8) return;
    swiped.current = true; // from here on, letting go never opens the listing
    load(at(dx < 0 ? 1 : -1));
    drag(dx, dx < 0 ? "next" : "prev");
  };
  const up = (e: PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || !swiped.current) return;
    const dx = e.clientX - s.x;
    const width = media.current!.clientWidth;
    const turn = e.type === "pointerup" && Math.abs(dx) > Math.min(60, width * 0.18);
    const step = dx < 0 ? 1 : -1;
    drag(turn ? -step * width : 0, dx < 0 ? "next" : "prev", true);
    settling.current = setTimeout(() => {
      if (turn) {
        const next = at(step);
        // The new photo takes the middle and the drag ends before the same paint.
        flushSync(() => {
          setBrowsing(true);
          setShow((v) => ({ ...v, target: next, index: next }));
          load(next, at(2 * step));
        });
      }
      rest();
    }, SETTLE_MS);
  };

  const side = (i: number) => (i === index ? "on" : i === (index + 1) % total ? "next" : i === (index - 1 + total) % total ? "prev" : undefined);
  return (
    <div ref={media} className="ds-media" onPointerEnter={enter} onPointerLeave={leave} onFocus={warm} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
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
              data-side={side(i)}
            />
          ) : null,
        )}
      </Link>
      {total > 1 && (
        <>
          <button type="button" aria-label={labels.prev} onClick={() => go(-1)} className="ds-media-btn ds-media-prev"><Chevron dir="prev" /></button>
          <button type="button" aria-label={labels.next} onClick={() => go(1)} className="ds-media-btn ds-media-next"><Chevron dir="next" /></button>
          <span aria-hidden="true" className="ds-dots">
            {photos.map((p, i) => <span key={p.url} className="ds-dot-mark" data-on={i === index || undefined} />)}
          </span>
          <span className="sr-only" aria-live="polite">{browsing ? fmt(labels.photoOf, { n: index + 1, total }) : ""}</span>
        </>
      )}
    </div>
  );
}
