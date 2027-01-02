"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { HeroSearchForm } from "@/components/hero-search-form";

type Props = Omit<ComponentProps<typeof HeroSearchForm>, "search" | "name"> & { start: string; close: string };
type Seed = { query: string; search: ComponentProps<typeof HeroSearchForm>["search"] };

/** The search in the home header, shown by nav.css once the hero has gone. /spaces has its own; the other pages have no hero. */
export function NavSearch(props: Props) {
  return usePathname() === "/" ? <ExpandingSearch {...props} /> : null;
}

/** What the hero's form holds right now. */
function readHero(): Seed {
  const values = [...new FormData(document.querySelector<HTMLFormElement>(".ph .ch-search")!)].map(([k, v]) => [k, String(v)]);
  const search = Object.fromEntries(values);
  return { query: new URLSearchParams(values).toString(), search: { ...search, guests: Number(search.guests) || undefined } as Seed["search"] };
}

/** A compact bar that grows in the header into the hero's own search form, while the page behind it dims. */
function ExpandingSearch({ start, close, ...form }: Props) {
  const [open, setOpen] = useState(false);
  const [seed, setSeed] = useState<Seed>(); // the form is there from the first time it opens
  const bar = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const before = useRef<{ box: DOMRect; height: number; refocus: boolean }>(undefined);

  const change = (next: boolean, refocus = false) => {
    before.current = { box: bar.current!.getBoundingClientRect(), height: bar.current!.closest("header")!.offsetHeight, refocus };
    setOpen(next);
  };
  const show = () => {
    // Starts from the hero's choices. If those have not changed since, the choices made here stay.
    const hero = readHero();
    if (hero.query !== seed?.query) setSeed(hero);
    change(true);
  };
  const hide = () => change(false, true);

  // The layout changes at once (nav.css); the bar and the header then move from where they were. Both states centre the bar in its place.
  useLayoutEffect(() => {
    const was = before.current;
    const el = bar.current!;
    const header = el.closest("header")!;
    if (!was) return;
    if (was.refocus) trigger.current!.focus({ preventScroll: true }); // only now: an inert button takes no focus
    for (const a of [...el.getAnimations(), ...header.getAnimations()]) a.cancel();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const k = (el as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1;
    const to = el.getBoundingClientRect();
    const timing = { duration: 340, easing: "cubic-bezier(0.2, 0.75, 0.2, 1)" };
    const dx = was.box.x + was.box.width / 2 - to.x - to.width / 2;
    el.animate({
      width: [`${was.box.width / k}px`, `${to.width / k}px`],
      height: [`${was.box.height / k}px`, `${to.height / k}px`],
      translate: [`${dx / k}px ${(was.box.y - to.y) / k}px`, "0px 0px"],
    }, timing);
    if (was.height !== header.offsetHeight) header.animate({ height: [`${was.height}px`, `${header.offsetHeight}px`] }, timing);
  }, [open]);

  // Scrolling on, or moving the focus into the page, dismisses the search too. The date sheet of tablets stands outside the header.
  useEffect(() => {
    if (!open) return;
    body.current!.focus({ preventScroll: true });
    const from = scrollY;
    const scrolled = () => { if (Math.abs(scrollY - from) > 80) change(false); };
    const focused = (e: FocusEvent) => { if (!(e.target as Element).closest(".site-top, .ch-dt")) change(false); };
    addEventListener("scroll", scrolled, { passive: true });
    document.addEventListener("focusin", focused);
    return () => {
      removeEventListener("scroll", scrolled);
      document.removeEventListener("focusin", focused);
    };
  }, [open]);

  return (
    <div
      className="nav-search"
      data-open={open || undefined}
      onKeyDown={(e) => { if (e.key === "Escape" && open && !(e.target as Element).closest("dialog")) hide(); }}
    >
      <div aria-hidden="true" className="ns-scrim" onClick={hide} />
      <div ref={bar} className="ns-bar">
        <button ref={trigger} type="button" aria-expanded={open} inert={open} onClick={show} className="ns-start">
          <span>{start}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
        </button>
        <div ref={body} tabIndex={-1} inert={!open} className="ns-form">
          {seed && <HeroSearchForm key={seed.query} name="nav" search={seed.search} {...form} />}
        </div>
      </div>
      <button type="button" aria-label={close} inert={!open} onClick={hide} className="ns-close">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
    </div>
  );
}
