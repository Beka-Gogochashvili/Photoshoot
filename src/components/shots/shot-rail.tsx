"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import type { Dictionary } from "@/i18n/get-dictionary";
import { fmt } from "@/i18n/format";
import type { Shot } from "@/modules/photos/shots";
import { dragScroll } from "@/components/drag-scroll";
import { ShotImage } from "./shot-image";

const loadViewer = () => import("./shot-viewer");
const ShotViewer = dynamic(() => loadViewer().then((m) => m.ShotViewer), { ssr: false });

/** The same width as in shots.css: up to it a page holds 2x2 photographs, above it 3x2. */
const SMALL = "(max-width: 970px)";
const subscribe = (changed: () => void) => {
  const media = matchMedia(SMALL);
  media.addEventListener("change", changed);
  return () => media.removeEventListener("change", changed);
};

/** A wide photo fills the 8:9 card by height, so it is drawn wider than the card. Phones say less: their screens have three dots per pixel. */
const sizes = (ratio: number) => {
  const k = Math.max(1, ratio * 9 / 8);
  const of = (width: number) => Math.round(width * k);
  return `(min-width: 3200px) ${of(420)}px, (min-width: 2200px) ${of(335)}px, (min-width: 1446px) ${of(280)}px, (min-width: 971px) ${of(20)}vw, (min-width: 720px) ${of(30)}vw, ${Math.round(45 * Math.min(k, 1.35))}vw`;
};

const two = (n: number) => String(n).padStart(2, "0");

/** Pages of photographs side by side. The row scrolls by itself (touch, trackpad) and a mouse can drag it (drag-scroll.ts); the arrows move it by a page, the arrow keys by a photograph. */
export function ShotRail({ shots, copy }: { shots: Shot[]; copy: Dictionary["shots"] }) {
  const rail = useRef<HTMLUListElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const first = useRef(0); // the first photograph on screen
  const goal = useRef<number | null>(null); // the page an arrow is scrolling to
  const size = useSyncExternalStore(subscribe, () => (matchMedia(SMALL).matches ? 4 : 6), () => 6);
  const [scrolled, setScrolled] = useState(0);
  const [index, setIndex] = useState<number | null>(); // undefined: never opened, so the viewer's code isn't needed yet

  const total = shots.length;
  const last = Math.ceil(total / size) - 1;
  const page = Math.min(scrolled, last);
  const from = page * size + 1;
  const to = Math.min(from + size - 1, total);

  const left = (p: number) => (rail.current!.children[p * size] as HTMLElement).offsetLeft;

  // Keeps the place when the page size changes, and when Next shows this page again: hiding it reset the scroll.
  useLayoutEffect(() => {
    goal.current = null;
    rail.current!.scrollLeft = (rail.current!.children[Math.floor(first.current / size) * size] as HTMLElement).offsetLeft;
  }, [size]);

  useEffect(() => dragScroll(rail.current!), []);

  const onScroll = () => {
    const { scrollLeft, clientWidth } = rail.current!;
    if (!clientWidth) return;
    const now = Math.round(scrollLeft / clientWidth);
    first.current = now * size;
    setScrolled(now);
  };

  const go = (p: number) => {
    goal.current = Math.max(0, Math.min(last, p));
    rail.current!.scrollTo({ left: left(goal.current), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  // From where the row is heading, so quick clicks add up. After the last page comes the first.
  const step = (by: 1 | -1) => go(((goal.current ?? page) + by + last + 1) % (last + 1));

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!by || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; // Alt+Left is the browser's Back
    e.preventDefault();
    const card = (e.target as Element).closest("li");
    (by < 0 ? card?.previousElementSibling : card?.nextElementSibling)?.querySelector("button")!.focus({ preventScroll: true });
  };

  const close = () => {
    flushSync(() => setIndex(null));
    opener.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <div className="st-photos" data-reveal="">
        <ul
          ref={rail}
          id="shot-rail"
          aria-label={copy.rail}
          onScroll={onScroll}
          onScrollEnd={() => { goal.current = null; }}
          onKeyDown={onKeyDown}
          onPointerEnter={loadViewer}
          className="st-rail"
          style={{ "--six": Math.ceil(total / 6) * 3, "--four": Math.ceil(total / 4) * 2 } as CSSProperties}
        >
          {shots.map(({ id, url, ratio, focus, verified, space, category, credit }, i) => {
            // Not taken at the space: the card says what it is and whose, never a place.
            const other = !verified && category && credit && { kind: copy.categories[category], by: fmt(copy.viewer.by, { author: credit.author }) };
            return (
            <li key={id}>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={fmt(verified ? copy.open : copy.openSimilar, { name: space.title, city: space.city }) + (other ? `. ${other.kind}. ${other.by}` : "")}
                // The browser alone may stop between two pages, and the snapping then returns to the wrong one.
                onFocus={() => go(Math.floor(i / size))}
                onClick={(e) => { opener.current = e.currentTarget; setIndex(i); }}
                className="st-card"
              >
                <ShotImage src={url} alt="" fill sizes={sizes(ratio)} draggable={false} style={{ objectPosition: focus }} className="st-img" />
                <span className="st-name">{`${two(i + 1)}\u00a0·\u00a0${(other ? other.kind : space.title).replace(" –", "\u00a0–")}`}<small>{other ? other.by : space.city}</small></span>
              </button>
            </li>
            );
          })}
        </ul>
      </div>
      <div className="st-pager">
        <p aria-hidden="true" className="st-range">{two(from)}–{two(to)}<small>{total}</small></p>
        <p aria-live="polite" className="sr-only">{fmt(copy.range, { from, to, total })}</p>
        <div className="st-arrows">
          <button type="button" aria-label={copy.prev} aria-controls="shot-rail" onClick={() => step(-1)}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 5-7 7 7 7" /></svg></button>
          <button type="button" aria-label={copy.next} aria-controls="shot-rail" onClick={() => step(1)}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg></button>
        </div>
      </div>
      {index !== undefined && <ShotViewer shots={shots} index={index} onMove={setIndex} onClose={close} copy={copy.viewer} />}
    </>
  );
}
