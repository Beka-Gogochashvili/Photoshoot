"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { fmt } from "@/i18n/format";

type Item = { slug: string; title: string; short: string; type?: string; place: string; photo: string; alt: string; ratio: number };
type Copy = { title: string; all: string; stack: string; list: string; preview: string; space: string; viewSpace: string; close: string };

/** Width a card's photo is drawn at (--fs-w in globals.css). */
const CARD_SIZES = "(min-width: 3200px) 840px, (min-width: 2200px) 672px, (min-width: 1534px) 560px, (min-width: 1051px) 36.5vw, (min-width: 754px) 520px, (min-width: 641px) 69vw, min(72vw, 390px)";
const PREVIEW_SIZES = "(min-width: 3200px) 1350px, (min-width: 2200px) 1080px, min(900px, 92vw)";

/**
 * Explore all spaces: four listings as a floating stack. Pointing at or focusing a card, or its row in the list, chooses it everywhere
 * (both panels and the ambient light) and pulls it slightly forward; the choice stays when the pointer leaves. Activating it opens its main photo.
 */
export function ExploreStack({ items, copy }: { items: Item[]; copy: Copy }) {
  const [active, setActive] = useState(0);
  const [pulled, setPulled] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  // The photo rises from its card and flattens into the panel.
  useEffect(() => {
    const d = dialog.current;
    if (preview === null || !d) return;
    d.showModal();
    // Next keeps a page you leave mounted but hidden: an open preview would hold the scroll lock on the next page.
    const leave = () => d.close();
    const card = stack.current!.querySelectorAll<HTMLElement>(".fs-surface")[preview];
    const cardPhoto = card.querySelector("img")!;
    const figure = d.querySelector<HTMLElement>(".fs-preview-photo")!;
    const loaded = cardPhoto.complete && cardPhoto.naturalWidth > 0;
    if (loaded) figure.style.backgroundImage = `url("${cardPhoto.currentSrc}")`; // shown until the larger file arrives
    if (!loaded || matchMedia("(prefers-reduced-motion: reduce)").matches) return leave;
    const from = card.getBoundingClientRect();
    const to = figure.getBoundingClientRect();
    const dx = from.left + from.width / 2 - to.left - to.width / 2;
    const dy = from.top + from.height / 2 - to.top - to.height / 2;
    figure.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height}) rotateX(38deg) rotateZ(-9deg)`, opacity: 0.82 }, { transform: "none", opacity: 1 }],
      { duration: 600, easing: "cubic-bezier(.22,.78,.2,1)" },
    );
    d.querySelector(".fs-preview-caption")!.animate([{ opacity: 0, transform: "translateY(9px)" }, { opacity: 1, transform: "none" }], { duration: 370, delay: 180, fill: "backwards" });
    return leave;
  }, [preview]);

  const close = () => {
    const d = dialog.current;
    if (!d?.open || d.dataset.closing !== undefined) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { d.close(); return; }
    d.dataset.closing = "";
    const done = () => d.close();
    d.firstElementChild!.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(12px) scale(.965)" }], { duration: 190, easing: "ease-in" }).finished.then(done, done);
  };
  // Not through the ref: it is empty when the page is already hidden.
  const closed = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    delete e.currentTarget.dataset.closing;
    setPreview(null);
    setPulled(false);
    opener.current?.focus({ preventScroll: true });
  };

  /** A card and its row in the list behave the same. */
  const control = (i: number) => ({
    type: "button" as const,
    "aria-label": fmt(copy.preview, { name: items[i].title }),
    "aria-haspopup": "dialog" as const,
    "data-active": i === active || undefined,
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === "touch" || preview !== null) return;
      setActive(i);
      setPulled(true);
    },
    onPointerLeave: () => { if (preview === null) setPulled(false); },
    onFocus: (e: React.FocusEvent) => {
      setActive(i);
      if (e.currentTarget.matches(":focus-visible")) setPulled(true);
    },
    onBlur: () => { if (preview === null) setPulled(false); },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      opener.current = e.currentTarget;
      setActive(i);
      setPreview(i);
    },
  });

  const current = items[active];
  const shown = preview === null ? null : items[preview];
  return (
    <section id="discover" aria-labelledby="explore-title" className="fs" data-pulled={pulled || undefined}>
      <div aria-hidden="true" className="fs-ambient">
        {items.map((item, i) => <i key={item.slug} data-on={i === active || undefined} />)}
      </div>
      <h2 id="explore-title" className="sr-only">{copy.title}</h2>
      <div className="fs-head" data-reveal="">
        <Link href="/spaces" className="pill fs-all"><span>{copy.all}</span></Link>
      </div>
      <div className="fs-layout">
        <div role="group" aria-label={copy.list} className="fs-picker" data-reveal="">
          {items.map((item, i) => (
            <button key={item.slug} {...control(i)} className="fs-pick">
              <Image src={item.photo} alt="" width={45} height={36} sizes="45px" draggable={false} />
              <span>{item.short}</span>
            </button>
          ))}
        </div>
        <div role="group" aria-label={copy.stack} className="fs-scene" data-reveal="">
          <div ref={stack} className="fs-stack">
            {items.map((item, i) => (
              <button key={item.slug} {...control(i)} className="fs-plane" style={{ "--layer": i, zIndex: items.length - i } as CSSProperties}>
                <span className="fs-surface">
                  <Image src={item.photo} alt="" fill sizes={CARD_SIZES} draggable={false} className="fs-img" />
                  <span className="fs-label">{item.title}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="fs-info" data-reveal="">
          <div aria-live="polite" aria-atomic="true">
            {current.type && <p className="fs-type">{current.type}</p>}
            <h3 className="fs-name">{current.title}</h3>
            <p className="fs-place">{current.place}</p>
          </div>
          <Link href={`/spaces/${current.slug}`} aria-label={`${copy.viewSpace}: ${current.title}`} className="fs-view">{copy.viewSpace}</Link>
        </div>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="fs-preview-title"
        className="fs-preview"
        style={{ "--ratio": shown?.ratio } as CSSProperties}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        onCancel={(e) => { e.preventDefault(); close(); }}
        onClose={closed}
      >
        {shown && (
          <div className="fs-preview-panel">
            <button type="button" onClick={close} aria-label={copy.close} className="fs-preview-close">
              <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m2.6 2.6 12.8 12.8M15.4 2.6 2.6 15.4" /></svg>
            </button>
            <figure className="fs-preview-photo">
              <Image src={shown.photo} alt={shown.alt} fill loading="eager" sizes={PREVIEW_SIZES} className="object-contain" />
            </figure>
            <div className="fs-preview-caption">
              <div>
                <h3 id="fs-preview-title" className="fs-preview-name">{shown.title}</h3>
                <p className="fs-preview-place">{shown.place}</p>
              </div>
              <Link href={`/spaces/${shown.slug}`} aria-label={`${copy.space}: ${shown.title}`} className="pill"><span>{copy.space}</span></Link>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
