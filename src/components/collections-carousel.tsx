"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { fmt } from "@/i18n/format";
import { cardPlace, createWalk } from "./collections-walk";

type Copy = { label: string; gallery: string; prev: string; next: string; position: string; explore: string; unrated: string };

/** The 3:2 photo fills a 5:8 card by height, so it is drawn 2.4 times as wide as the card. */
const PHOTO_SIZES = "(min-width: 3200px) 1377px, (min-width: 2200px) 1102px, (min-width: 1610px) 918px, (min-width: 641px) 57vw, (min-width: 455px) 644px, 142vw";

const Chevron = ({ d }: { d: string }) => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className="cw-chevron" fill="none" stroke="currentColor" strokeWidth="1.1"><path d={d} /></svg>
);

/** Collections: five portrait cards on a ring, the chosen one in the middle. Movement lives in collections-walk.ts, looks and studio light in styles/collections.css. */
export function CollectionsCarousel({ items, copy }: { items: { title: string; photo: string; href: string; light: string }[]; copy: Copy }) {
  const stage = useRef<HTMLDivElement>(null);
  const walk = useRef<ReturnType<typeof createWalk>>(null);
  const [active, setActive] = useState(0);
  // The hidden cards' photos wait for the first one, then load before they turn into view.
  const [loadAll, setLoadAll] = useState(false);

  useEffect(() => {
    const w = (walk.current = createWalk(stage.current!, setActive));
    return () => w.destroy();
  }, []);

  // Keyboard focus on a card moves with the choice, never left on a card at the side.
  useEffect(() => {
    if (document.activeElement?.matches(".cw-card")) stage.current?.querySelectorAll<HTMLElement>(".cw-card")[active].focus({ preventScroll: true });
  }, [active]);

  const current = items[active];
  return (
    // No style prop here: the hero's script writes its colour (--spill) on this element.
    // Focus that arrives before the row was ever on screen shows it at once, without the entrance.
    <section id="collections" aria-labelledby="collections-title" className="cw" data-light={current.light} onFocus={() => { if (stage.current!.dataset.reveal === "wait") stage.current!.dataset.entered = ""; }}>
      {/* The approved card outline with its recessed corner, as a fraction of the card. */}
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <clipPath id="cw-notch" clipPathUnits="objectBoundingBox">
          <path d="M .085 0 H .64 C .705 0 .731 .018 .735 .041 C .742 .072 .766 .098 .823 .098 H .922 C .972 .098 1 .12 1 .154 V .947 C 1 .979 .967 1 .915 1 H .085 C .033 1 0 .979 0 .947 V .053 C 0 .021 .033 0 .085 0 Z" />
        </clipPath>
      </svg>
      <h2 id="collections-title" className="cw-heading">{copy.label}</h2>
      <button type="button" className="cw-arrow cw-prev" aria-label={copy.prev} onClick={() => walk.current?.step(-1)}><Chevron d="m11.5 2.7-7.3 7.3 7.3 7.3" /></button>
      <button type="button" className="cw-arrow cw-next" aria-label={copy.next} onClick={() => walk.current?.step(1)}><Chevron d="m8.5 2.7 7.3 7.3-7.3 7.3" /></button>
      <div ref={stage} className="cw-stage" data-reveal="" tabIndex={0} role="group" aria-label={copy.gallery}>
        {items.map((item, i) => {
          const { vars, depth, side } = cardPlace(i, 0, items.length); // first paint; the walk moves the cards from here
          return (
            <button
              key={item.href}
              type="button"
              className="cw-card"
              data-depth={depth}
              data-side={side}
              style={{ ...vars, "--order": vars["--dist"] } as CSSProperties} // --order: its turn in the entrance, which stays the same when the cards move
              aria-pressed={i === active}
              tabIndex={i === active ? 0 : -1}
              onClick={() => walk.current?.select(i)}
            >
              <span className="cw-photo" style={{ clipPath: "url(#cw-notch)" }}>
                <Image src={item.photo} alt="" fill sizes={PHOTO_SIZES} loading={loadAll ? "eager" : "lazy"} onLoad={() => setLoadAll(true)} draggable={false} className="cw-img" />
                <span className="cw-title">{item.title}</span>
              </span>
              {/* Place kept for a real rating; nothing is rated yet. */}
              <span className="cw-rating"><span aria-hidden="true">☆ —</span><span className="sr-only">{copy.unrated}</span></span>
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">{fmt(copy.position, { n: active + 1, total: items.length, title: current.title })}</p>
      <div className="cw-foot">
        <Link href={current.href} className="cw-cta">{copy.explore}<span className="sr-only">: {current.title}</span></Link>
      </div>
    </section>
  );
}
