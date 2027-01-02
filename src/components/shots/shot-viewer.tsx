"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type SyntheticEvent } from "react";
import { fmt } from "@/i18n/format";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { Shot } from "@/modules/photos/shots";
import { ShotImage } from "./shot-image";

const STAGE_SIZES = "(min-width: 3200px) 792px, (min-width: 2200px) 634px, (min-width: 1022px) 528px, (min-width: 720px) 52vw, 100vw";

const Icon = ({ d, width = 1.5 }: { d: string; width?: number }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

/** Until the large file is in, the largest copy of the same photo the page already has stands behind it. */
function standIn(img: HTMLImageElement) {
  if (img.complete && img.naturalWidth) return;
  const file = (src: string) => src.replace(/([,&]w[_=])\d+/, "$1");
  const [copy] = [...document.images]
    .filter((i) => i !== img && i.complete && i.naturalWidth && file(i.currentSrc) === file(img.src))
    .sort((a, b) => b.naturalWidth - a.naturalWidth);
  if (copy) img.style.backgroundImage = `url("${copy.currentSrc}")`;
}

/** One photograph large, with the space it was taken at (or one that only looks alike) to compare. */
export function ShotViewer({ shots, index, onMove, onClose, copy }: {
  shots: Shot[];
  /** The photograph shown; null: closed. */
  index: number | null;
  onMove: (index: number) => void;
  onClose: () => void;
  copy: Dictionary["shots"]["viewer"];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const outside = useRef(false); // the press began on the backdrop
  const start = useRef<{ x: number; y: number } | null>(null);
  const titleId = useId();
  // The photo of a space loads once it is asked for (`shot`), and shows (`on`) once it is there.
  const [look, setLook] = useState<{ shot: Shot; on: boolean; ready: boolean } | null>(null);

  const total = shots.length;
  const at = index ?? 0;
  const shot = index === null ? undefined : shots[index];
  const open = !!shot;

  // Next keeps a page you leave mounted but hidden, and runs this cleanup: an open viewer would hold the scroll lock on the next page.
  useEffect(() => {
    if (!open) return;
    const d = dialog.current!;
    const page = document.documentElement;
    page.style.setProperty("--bar", `${innerWidth - page.clientWidth}px`);
    d.showModal();
    d.querySelector<HTMLElement>(".sv-close")!.focus({ preventScroll: true }); // Chrome would pick the panel when it scrolls
    return () => d.close();
  }, [open]);

  useLayoutEffect(() => dialog.current!.querySelectorAll<HTMLImageElement>(".sv-photo").forEach(standIn), [shot, look?.shot]);

  const close = () => {
    const d = dialog.current;
    if (!d?.open || d.dataset.closing !== undefined) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { d.close(); return; }
    d.dataset.closing = "";
    const done = () => d.close();
    d.firstElementChild!.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(12px)" }], { duration: 190, easing: "ease-in" }).finished.then(done, done);
  };
  const closed = (e: SyntheticEvent<HTMLDialogElement>) => {
    delete e.currentTarget.dataset.closing;
    if (e.currentTarget.open) return; // StrictMode closed and reopened it before this event arrived
    setLook(null);
    onClose();
  };

  const move = (to: number) => {
    setLook((l) => l && { ...l, on: false });
    dialog.current!.firstElementChild!.scrollTop = 0; // on small phones the thumbnails are below the photo
    onMove((to + total) % total);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!by || total < 2 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; // Alt+Left is the browser's Back
    e.preventDefault();
    move(at + by);
  };
  const onPointerUp = (e: PointerEvent) => {
    const from = start.current;
    start.current = null;
    if (!from || !e.isPrimary || total < 2) return;
    const dx = e.clientX - from.x;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - from.y) * 1.5) move(at + (dx < 0 ? 1 : -1));
  };

  const content = () => {
    if (!shot) return null;
    const { space, verified } = shot;
    const mine = look?.shot.id === shot.id ? look : null;
    const ask = (on: boolean) => setLook({ shot, ready: !!mine?.ready, on });
    const warm = () => { if (!mine) ask(false); };
    const spaceShown = !!(mine?.on && mine.ready);
    const { credit } = spaceShown ? space.photo! : shot;
    // The neighbours wait behind the photo. In list order, so React never moves an image, which would cut its fade.
    const layers = [...new Set([at, (at + 1) % total, (at - 1 + total) % total])].sort((a, b) => a - b);
    const by = credit && `${fmt(copy.by, { author: credit.author })} · ${credit.license}`;
    const position = fmt(copy.position, { n: at + 1, total });
    const href = `/spaces/${space.slug}`;

    return (
      <div className="sv-panel">
        <button type="button" onClick={close} aria-label={copy.close} className="sv-close"><Icon d="M5 5l14 14M19 5 5 19" /></button>
        <div
          className="sv-stage"
          onPointerDown={(e) => { start.current = e.isPrimary && e.pointerType !== "mouse" ? { x: e.clientX, y: e.clientY } : null; }}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { start.current = null; }}
        >
          {layers.map((i) => {
            const on = i === at && !spaceShown;
            return <ShotImage key={shots[i].id} src={shots[i].url} alt={on ? shots[i].alt : ""} fill sizes={STAGE_SIZES} loading="eager" fetchPriority={i === at ? "high" : "low"} draggable={false} data-on={on || undefined} className="sv-photo" />;
          })}
          {look?.shot.space.photo && (
            <ShotImage
              key={`space-${look.shot.id}`}
              src={look.shot.space.photo.url}
              alt={spaceShown ? look.shot.space.photo.alt : ""}
              fill
              sizes={STAGE_SIZES}
              loading="eager"
              draggable={false}
              onLoad={() => setLook((l) => l && { ...l, ready: true })}
              onError={() => setLook(null)}
              data-on={spaceShown || undefined}
              className="sv-photo"
            />
          )}
          {total > 1 && (
            <>
              <p aria-hidden="true" className="sv-count">{position}</p>
              <button type="button" aria-label={copy.prev} onClick={() => move(at - 1)} className="sv-arrow sv-prev"><Icon d="m15 5-7 7 7 7" /></button>
              <button type="button" aria-label={copy.next} onClick={() => move(at + 1)} className="sv-arrow sv-next"><Icon d="m9 5 7 7-7 7" /></button>
            </>
          )}
          {space.photo && (
            <div role="group" aria-label={copy.compare} className="sv-compare">
              <button type="button" aria-pressed={!mine?.on} onClick={() => { if (mine) ask(false); }}>{copy.shot}</button>
              <button type="button" aria-pressed={!!mine?.on} onPointerEnter={warm} onFocus={warm} onClick={() => ask(true)}>{verified ? copy.space : copy.similar}</button>
            </div>
          )}
        </div>
        <div className="sv-info">
          {/* Only customer photos come without a credit. */}
          {!shot.credit && <p lang="en" className="sv-brand">Shot at FrameSpot</p>}
          {credit && <a href={credit.href} target="_blank" rel="noopener noreferrer" aria-label={`${by}. ${copy.source}`} className="sv-credit">{by}{"\u00a0"}<Icon d="M6 18 18 6M8 6h10v10" /></a>}
          <p className="sv-kind">{verified ? copy.takenAt : copy.inspiration}</p>
          <h2 id={titleId} className="sv-title"><Link href={href}>{space.title}</Link></h2>
          <p className="sv-place">{space.place}</p>
          {total > 1 && (
            <div role="group" aria-label={copy.related} className="sv-related">
              {/* Keyed by position: the buttons stay when the photos change, and with them the focus. */}
              {Array.from({ length: Math.min(4, total) }, (_, n) => {
                const i = (at + n) % total;
                const s = shots[i];
                return (
                  <button key={n} type="button" aria-label={s.verified ? s.space.title : `${copy.similar}: ${s.space.title}`} aria-current={n ? undefined : "true"} onClick={() => move(i)}>
                    <ShotImage src={s.url} alt="" fill sizes="100px" loading="eager" style={{ objectPosition: s.focus }} />
                  </button>
                );
              })}
            </div>
          )}
          <Link href={href} className="pill sv-cta"><span>{copy.viewSpace}<Icon d="M5 19 19 5M6 5h13v13" /></span></Link>
        </div>
        <p aria-live="polite" className="sr-only">{`${shot.alt}, ${position}`}</p>
      </div>
    );
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className="sv"
      onPointerDown={(e) => { outside.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (outside.current && e.target === e.currentTarget) close(); }}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClose={closed}
      onKeyDown={onKeyDown}
    >
      {content()}
    </dialog>
  );
}
