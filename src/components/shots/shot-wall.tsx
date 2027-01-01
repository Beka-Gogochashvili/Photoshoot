"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { fmt } from "@/i18n/format";
import type { Shot, ShotCategory } from "@/modules/photos/shots";
import { ShotImage } from "./shot-image";
import { layout, shape } from "./shot-layout";
import { ShotViewer } from "./shot-viewer";

// Minimal shape of the Navigation API (not yet in this TypeScript DOM lib).
type Navigation = { currentEntry: { index: number } | null; entries: () => { url: string | null }[] };

/** Coming from the home page, it goes Back, so the browser restores the place the visitor left. Otherwise it is a plain link. */
export function BackLink({ label }: { label: string }) {
  const back = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const nav = (window as { navigation?: Navigation }).navigation;
    const from = nav?.entries()[(nav.currentEntry?.index ?? 0) - 1]?.url;
    if (!from || new URL(from).pathname !== "/") return;
    e.preventDefault();
    history.back();
  };
  return (
    <Link href="/#shot" onClick={back} aria-label={label} className="sg-back">← FrameSpot    </Link>
  );
}

/** The widths of a column; a photograph cropped at the sides is drawn wider than its tile. */
const sizes = (shot: Shot) => {
  const k = Math.max(1, shot.ratio / shape(shot.ratio));
  const at = (width: number, unit: string) => `${+(width * k).toFixed(1)}${unit}`;
  return `(min-width: 3200px) ${at(607, "px")}, (min-width: 2200px) ${at(481, "px")}, (min-width: 1756px) ${at(401, "px")}, (min-width: 1024px) ${at(23, "vw")}, (min-width: 700px) ${at(31, "vw")}, ${at(46, "vw")}`;
};

/** The filters and the photographs of "Behind the Frame". The chosen filter lives in the address (?kind=), so reload and Back keep it. */
export function ShotWall({ shots, kinds, copy }: { shots: Shot[]; kinds: ShotCategory[]; copy: Dictionary["shots"] }) {
  const asked = useSearchParams().get("kind");
  const kind = kinds.length > 1 ? kinds.find((k) => k === asked) : undefined;
  const shown = kind ? shots.filter((s) => s.category === kind) : shots;
  const { wall, tiles } = layout(shown.map((s) => s.ratio), !kind);

  const [index, setIndex] = useState<number | null>(null);
  const filters = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  // After the viewer's own effects, so its dialog no longer holds the focus.
  useEffect(() => {
    if (index === null) opener.current?.focus({ preventScroll: true });
  }, [index]);
  // Next keeps a page you leave mounted but hidden: coming back must not find the viewer open.
  useEffect(() => () => {
    opener.current = null;
    setIndex(null);
  }, []);
  useEffect(() => {
    const row = filters.current;
    const on = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && on) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 });
  }, [kind]);

  const choose = (to?: string) => history.replaceState(null, "", to ? `?kind=${to}` : location.pathname);

  return (
    <>
      {kinds.length > 1 && (
        <div ref={filters} role="group" aria-label={copy.filters} className="sg-filters">
          {[undefined, ...kinds].map((k) => (
            <button key={k ?? "all"} type="button" aria-pressed={k === kind} onClick={() => choose(k)}><span>{k ? copy.categories[k] : copy.all}</span></button>
          ))}
        </div>
      )}
      <p role="status" className="sr-only">{fmt(copy.count, { count: shown.length })}</p>
      <div className="sg-wall">
        <ul
          style={wall}
          data-all={kind ? undefined : ""}
          // The drift gives every photograph a layer of its own: too much for a weak computer. Set before anyone scrolls, so nothing jumps.
          ref={(el) => {
            const { deviceMemory = 8, hardwareConcurrency } = navigator as Navigator & { deviceMemory?: number };
            el?.toggleAttribute("data-still", deviceMemory <= 4 || hardwareConcurrency <= 4);
          }}
        >
          {shown.map((shot, i) => {
            const { title: name, city } = shot.space;
            return (
              <li key={shot.id} style={tiles[i]}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={fmt(shot.verified ? copy.open : copy.openSimilar, { name, city })}
                  onClick={(e) => { opener.current = e.currentTarget; setIndex(i); }}
                  className="sg-open"
                >
                  <ShotImage src={shot.url} alt="" fill sizes={sizes(shot)} preload={i < 2} loading={i === 2 || i === 3 ? "eager" : undefined} draggable={false} style={{ objectPosition: shot.focus }} className="sg-img" />
                  <span className="sg-copy">{shot.credit?.author ?? name}<small>{shot.verified ? (shot.credit ? name : city) : `${copy.viewer.similar} · ${name}`}</small></span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <ShotViewer shots={shown} index={index} onMove={setIndex} onClose={() => setIndex(null)} copy={copy.viewer} />
    </>
  );
}
