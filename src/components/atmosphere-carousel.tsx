"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { fmt } from "@/i18n/format";
import { cardPlace, createDrift } from "./atmosphere-drift";

type Item = { key: string; title: string; photo: string; href: string };
type Copy = { label: string; gallery: string; prev: string; next: string; position: string; explore: string };

/** Vintage opens in the middle. */
const FIRST = 1;

/** Photos fill the near-square card by height; the widest one (16:9) is drawn at 1.84 times the card's height. */
const PHOTO_SIZES = "(min-width: 3200px) 1045px, (min-width: 2200px) 836px, (min-width: 1434px) 697px, (min-width: 1021px) 49vw, (min-width: 801px) 496px, (min-width: 675px) 70vw, 470px";

const Chevron = ({ d }: { d: string }) => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className="at-chevron" fill="none" stroke="currentColor" strokeWidth="1.4"><path d={d} /></svg>
);

/** Explore by atmosphere: four near-square cards on a ring, three in view. Movement lives in atmosphere-drift.ts, looks in globals.css (.at). */
export function AtmosphereCarousel({ items, copy }: { items: Item[]; copy: Copy }) {
  const stage = useRef<HTMLDivElement>(null);
  const drift = useRef<ReturnType<typeof createDrift>>(null);
  const [active, setActive] = useState(FIRST);
  // The hidden card's photo waits for the first one, then loads before it turns into view.
  const [loadAll, setLoadAll] = useState(false);

  useEffect(() => {
    const d = (drift.current = createDrift(stage.current!, FIRST, setActive));
    return () => d.destroy();
  }, []);

  // Keyboard focus on a card moves with the choice, never left on a card at the side.
  useEffect(() => {
    if (document.activeElement?.matches(".at-card")) stage.current?.querySelectorAll<HTMLElement>(".at-card")[active].focus({ preventScroll: true });
  }, [active]);

  const current = items[active];
  return (
    <section id="atmosphere" aria-labelledby="atmosphere-title" className="at">
      <div className="at-inner">
        <div className="at-head" data-reveal="">
          <button type="button" className="at-nav at-prev" aria-label={copy.prev} onClick={() => drift.current?.step(-1)}><Chevron d="M12 3.5 5.5 10l6.5 6.5" /></button>
          <h2 id="atmosphere-title" className="at-heading">{copy.label}</h2>
          <button type="button" className="at-nav at-next" aria-label={copy.next} onClick={() => drift.current?.step(1)}><Chevron d="m8 3.5 6.5 6.5L8 16.5" /></button>
        </div>
        <div ref={stage} className="at-stage" data-reveal="" tabIndex={0} role="group" aria-label={copy.gallery}>
          {/* One tint of light per atmosphere; the chosen one fades in. */}
          {items.map((item, i) => <span key={item.key} aria-hidden="true" className="at-halo" data-tint={item.key} data-on={i === active || undefined} />)}
          {items.map((item, i) => {
            const { vars, depth, side } = cardPlace(i, FIRST, items.length); // first paint; the drift moves the cards from here
            return (
              <button
                key={item.key}
                type="button"
                className="at-card"
                data-depth={depth}
                data-side={side}
                style={vars as CSSProperties}
                aria-pressed={i === active}
                tabIndex={i === active ? 0 : -1}
                onClick={() => drift.current?.select(i)}
              >
                <Image src={item.photo} alt="" fill sizes={PHOTO_SIZES} loading={loadAll ? "eager" : "lazy"} onLoad={() => setLoadAll(true)} draggable={false} className="at-img" />
                <span className="at-title">{item.title}</span>
              </button>
            );
          })}
        </div>
        <p className="sr-only" aria-live="polite">{fmt(copy.position, { n: active + 1, total: items.length, title: current.title })}</p>
        <Link href={current.href} className="at-cta" data-reveal="">
          {copy.explore}<span className="sr-only">: {current.title}</span>
          <svg aria-hidden="true" viewBox="0 0 10 10" className="at-out" fill="none" stroke="currentColor"><path d="M1 9 9 1M3.2 1H9v5.8" /></svg>
        </Link>
      </div>
    </section>
  );
}
