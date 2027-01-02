"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { shutter } from "@/components/cinema/shutter";
import { dragScroll } from "@/components/drag-scroll";
import { FavoriteButton } from "@/components/favorite-button";
import { NavLink } from "@/components/nav-link";
import { fmt } from "@/i18n/format";

type Photo = { url: string; alt: string; focus?: string; ratio: number };
type Item = { slug: string; title: string; city: string; place: string; photos: Photo[] };
type Copy = { title: string; all: string; allShort: string; prev: string; next: string; preview: string; space: string; save: string; close: string };

/** A 3:2 photo fills a 4:5 card by height, so it is drawn 1.9 times as wide as the card. Phones say less: their screens have three dots per pixel. */
const CARD_SIZES = "(min-width: 3200px) 720px, (min-width: 2200px) 570px, (min-width: 1446px) 475px, (min-width: 1131px) 33vw, (min-width: 891px) 42vw, (min-width: 701px) 56vw, 60vw";
const PREVIEW_SIZES = "(min-width: 3200px) 1350px, (min-width: 2200px) 1080px, min(900px, 92vw)";

const Chevron = ({ d }: { d: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

/** One listing: its cover, and the other photos while the pointer is on their dots. Only photos that were asked for load. */
function Card({ item, copy, onOpen }: { item: Item; copy: Copy; onOpen: (photo: number, card: HTMLElement) => void }) {
  // `target` was asked for, `index` is on screen: it follows once its photo has loaded, so a slow one never leaves a blank card.
  const [{ index, target, ready }, setShow] = useState({ index: 0, target: 0, ready: [0] });
  const [dots, setDots] = useState(false); // made when a mouse first comes: up front, all cards together have a hundred and more
  const show = (i: number) => setShow((s) => ({ ...s, target: i, index: s.ready.includes(i) ? i : s.index }));
  const arrived = (i: number) => setShow((s) => ({ ...s, ready: s.ready.includes(i) ? s.ready : [...s.ready, i], index: i === s.target ? i : s.index }));

  return (
    <li className="dr-card" onPointerEnter={(e) => { if (e.pointerType === "mouse") setDots(true); }}>
      <button type="button" aria-haspopup="dialog" aria-label={`${fmt(copy.preview, { name: item.title })}, ${item.city}`} onClick={(e) => onOpen(index, e.currentTarget)} className="dr-open">
        {item.photos.map((p, i) => (i === target || ready.includes(i)) && (
          <Image
            key={p.url}
            src={p.url}
            alt=""
            fill
            sizes={CARD_SIZES}
            draggable={false}
            loading={i ? "eager" : "lazy"}
            onLoad={() => arrived(i)}
            data-on={i === index || undefined}
            style={{ objectPosition: p.focus }}
            className="dr-img"
          />
        ))}
        <span className="dr-copy">{item.title}<small>{item.city}</small></span>
      </button>
      <FavoriteButton slug={item.slug} label={fmt(copy.save, { name: item.title })} variant="photo" />
      {dots && item.photos.length > 1 && (
        // For the mouse only: the keyboard and screen readers get the photos on the listing, not twenty more stops per card.
        <span aria-hidden="true" className="dr-dots">
          {item.photos.map((p, i) => (
            <button key={p.url} type="button" tabIndex={-1} data-on={i === target || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && show(i)} onClick={() => show(i)} />
          ))}
        </span>
      )}
    </li>
  );
}

/** Discover spaces: one row of equal cards. The row scrolls by itself (touch, trackpad) and a mouse can drag it (drag-scroll.ts); arrows and keys move it by one card. A card opens a photo of the space. */
export function ExploreRail({ items, copy }: { items: Item[]; copy: Copy }) {
  const rail = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const goal = useRef<number | null>(null); // the card an arrow is scrolling to
  const [end, setEnd] = useState({ first: true, last: false });
  const [preview, setPreview] = useState<{ item: Item; photo: Photo } | null>(null);

  useEffect(() => dragScroll(rail.current!), []);

  // The arrows follow the first and the last card, whatever moved them: scrolling, a resize, another language or other listings.
  useEffect(() => {
    const cards = rail.current!.children;
    const first = cards[0];
    const observer = new IntersectionObserver((entries) => setEnd((was) => {
      const now = { ...was };
      for (const e of entries) {
        if (e.target === first) now.first = e.isIntersecting;
        if (e.target === cards[cards.length - 1]) now.last = e.isIntersecting;
      }
      return now;
    }), { root: rail.current, rootMargin: "99999px 0px", threshold: 0.97 });
    observer.observe(first);
    observer.observe(cards[cards.length - 1]);
    return () => observer.disconnect();
  }, [items]);

  // Next keeps a page you leave mounted but hidden: an open preview would hold the scroll lock on the next page.
  useEffect(() => {
    const d = dialog.current!;
    return () => d.close();
  }, []);

  const step = (by: 1 | -1) => {
    const r = rail.current!;
    const width = (r.children[1] as HTMLElement).offsetLeft - (r.children[0] as HTMLElement).offsetLeft;
    const last = Math.ceil((r.scrollWidth - r.clientWidth) / width - 0.05);
    // From where the row is heading, so quick clicks add up.
    goal.current = Math.max(0, Math.min(last, (goal.current ?? Math.round(r.scrollLeft / width)) + by));
    r.scrollTo({ left: goal.current * width, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!by || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; // Alt+Left is the browser's Back
    e.preventDefault();
    const card = (e.target as Element).closest("li");
    const to = by < 0 ? card?.previousElementSibling : card?.nextElementSibling;
    to?.querySelector<HTMLElement>(".dr-open")!.focus();
  };

  const open = (item: Item, photo: Photo, card: HTMLElement) => void shutter.capture(() => {
    opener.current = card;
    flushSync(() => setPreview({ item, photo }));
    const shown = card.querySelector<HTMLImageElement>("img[data-on]");
    // The card's smaller file stands in until the large one arrives.
    if (shown?.naturalWidth) dialog.current!.querySelector<HTMLElement>(".fs-preview-photo")!.style.backgroundImage = `url("${shown.currentSrc}")`;
    dialog.current!.showModal();
  }, card);

  const close = () => {
    const d = dialog.current;
    if (!d?.open || d.dataset.closing !== undefined) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { d.close(); return; }
    d.dataset.closing = "";
    const done = () => d.close();
    d.firstElementChild!.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(12px) scale(.965)" }], { duration: 190, easing: "ease-in" }).finished.then(done, done);
  };
  // Not through the ref: it is empty when the page is already hidden.
  const closed = (e: SyntheticEvent<HTMLDialogElement>) => {
    delete e.currentTarget.dataset.closing;
    setPreview(null);
    opener.current?.focus({ preventScroll: true });
  };

  return (
    <section id="discover" aria-labelledby="discover-title" className="dr">
      <div className="dr-head" data-reveal="">
        <h2 id="discover-title" className="dr-title">{copy.title}</h2>
        <NavLink href="/spaces" aria-label={copy.all} className="dr-all">
          <span className="dr-all-long">{copy.all}</span><span className="dr-all-short">{copy.allShort}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d="M6 18 18 6M6 6h12v12" /></svg>
        </NavLink>
      </div>
      <div className="dr-wrap" data-reveal="">
        <ul ref={rail} onKeyDown={onKeyDown} onScrollEnd={() => { goal.current = null; }} className="dr-rail">
          {items.map((item) => <Card key={item.slug} item={item} copy={copy} onOpen={(photo, card) => open(item, item.photos[photo], card)} />)}
        </ul>
        <button type="button" aria-label={copy.prev} aria-disabled={end.first} onClick={() => step(-1)} className="dr-arrow dr-prev"><Chevron d="m15 5-7 7 7 7" /></button>
        <button type="button" aria-label={copy.next} aria-disabled={end.last} onClick={() => step(1)} className="dr-arrow dr-next"><Chevron d="m9 5 7 7-7 7" /></button>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="fs-preview-title"
        className="fs-preview"
        style={{ "--ratio": preview?.photo.ratio } as CSSProperties}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        onCancel={(e) => { e.preventDefault(); close(); }}
        onClose={closed}
      >
        {preview && (
          <div className="fs-preview-panel">
            <button type="button" onClick={close} aria-label={copy.close} className="fs-preview-close">
              <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m2.6 2.6 12.8 12.8M15.4 2.6 2.6 15.4" /></svg>
            </button>
            <figure className="fs-preview-photo">
              <Image src={preview.photo.url} alt={preview.photo.alt} fill loading="eager" sizes={PREVIEW_SIZES} className="object-contain" />
            </figure>
            <div className="fs-preview-caption">
              <div>
                <h3 id="fs-preview-title" className="fs-preview-name">{preview.item.title}</h3>
                <p className="fs-preview-place">{preview.item.place}</p>
              </div>
              <Link href={`/spaces/${preview.item.slug}`} aria-label={`${copy.space}: ${preview.item.title}`} className="pill"><span>{copy.space}</span></Link>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
