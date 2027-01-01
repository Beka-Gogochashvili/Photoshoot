"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { NavLink } from "@/components/nav-link";
import { fmt } from "@/i18n/format";
import { cardPlace, createWalk } from "./collections-walk";

type Copy = { label: string; gallery: string; prev: string; next: string; position: string; explore: string };
type Sleeve = { title: string; href: string; count: string; photo: string; name: string[]; city: string; layout: string; ink: string; film: string[] };

/** A 3:2 photo fills the print by height, so it is drawn almost twice as wide as the sleeve. */
const PHOTO_SIZES = "(min-width: 2200px) 800px, (min-width: 761px) min(33vw, 56vh), min(104vw, 54vh)";

const Chevron = ({ d }: { d: string }) => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className="cw-chevron" fill="none" stroke="currentColor" strokeWidth="1.2"><path d={d} /></svg>
);

/** Collections: five film sleeves fanned out on a ring, the chosen one in the middle. Movement lives in collections-walk.ts, looks in styles/collections.css. */
export function CollectionsCarousel({ items, copy }: { items: Sleeve[]; copy: Copy }) {
  const stage = useRef<HTMLDivElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const walk = useRef<ReturnType<typeof createWalk>>(null);
  const [active, setActive] = useState(0);
  // The hidden sleeves' photos wait for the first one, then load before they turn into view.
  const [loadAll, setLoadAll] = useState(false);

  useEffect(() => {
    const w = (walk.current = createWalk(stage.current!, setActive));
    return () => w.destroy();
  }, []);

  // Keyboard focus on a sleeve moves with the choice, never left on one at the side.
  useEffect(() => {
    if (document.activeElement?.matches(".cw-card")) stage.current?.querySelectorAll<HTMLElement>(".cw-card")[active].focus({ preventScroll: true });
  }, [active]);

  const current = items[active];
  return (
    // Focus that arrives before the row was ever on screen shows it at once, without the entrance.
    <section id="collections" aria-labelledby="collections-title" className="cw" onFocus={() => { if (stage.current!.dataset.reveal === "wait") stage.current!.dataset.entered = ""; }}>
      <h2 id="collections-title" className="cw-heading">{copy.label}</h2>
      <div className="cw-row">
        <button type="button" className="cw-arrow cw-prev" aria-label={copy.prev} onClick={() => walk.current?.step(-1)}><Chevron d="m12.5 4-6 6 6 6" /></button>
        <button type="button" className="cw-arrow cw-next" aria-label={copy.next} onClick={() => walk.current?.step(1)}><Chevron d="m7.5 4 6 6-6 6" /></button>
        <div ref={stage} className="cw-stage" data-reveal="" tabIndex={0} role="group" aria-label={copy.gallery}>
          {items.map((item, i) => {
            const { vars, depth } = cardPlace(i, 0, items.length); // first paint; the walk moves the sleeves from here
            return (
              <button
                key={item.href}
                type="button"
                className="cw-card"
                data-depth={depth}
                style={{ ...vars, "--order": vars["--dist"] } as CSSProperties} // --order: its turn in the entrance, which stays the same when the sleeves move
                aria-label={i === active ? `${copy.explore}: ${item.title}` : item.title}
                aria-pressed={i === active}
                tabIndex={i === active ? 0 : -1}
                // The sleeve in the middle goes where the link under it goes.
                onClick={() => (i === active ? link.current?.click() : walk.current?.select(i))}
              >
                <span className="cw-sleeve">
                  {i === active && loadAll && (
                    <span className="cw-film">
                      {item.film.map((url) => <span key={url}><Image src={url} alt="" fill sizes="90px" draggable={false} className="object-cover" /></span>)}
                    </span>
                  )}
                  <span className="cw-print" data-layout={item.layout} style={{ "--ink": item.ink } as CSSProperties}>
                    <span className="cw-photo"><Image src={item.photo} alt="" fill sizes={PHOTO_SIZES} loading={loadAll ? "eager" : "lazy"} onLoad={() => setLoadAll(true)} draggable={false} className="object-cover" /></span>
                    <span className="cw-line cw-mast"><span>FS / 0{i + 1}</span><span>FRAME SPOT</span></span>
                    <span className="cw-name">{item.name.map((line) => <span key={line}>{line}</span>)}</span>
                    <span className="cw-line cw-stock"><span>35 MM</span><span>{item.city}</span></span>
                    <span className="cw-sheen" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="cw-ticks">
        {items.map((item, i) => <button key={item.href} type="button" aria-label={item.title} aria-current={i === active || undefined} onClick={() => walk.current?.select(i)} />)}
      </div>
      <p className="sr-only" aria-live="polite">{fmt(copy.position, { n: active + 1, total: items.length, title: current.title })}</p>
      <NavLink ref={link} href={current.href} aria-label={`${copy.explore}: ${current.title}, ${current.count}`} className="cw-cta">
        {current.title}
        <span>{current.count} <svg aria-hidden="true" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M2 10 10 2M3.5 2H10v6.5" /></svg></span>
      </NavLink>
    </section>
  );
}
