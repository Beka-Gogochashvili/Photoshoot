"use client";

import { useEffect } from "react";
import { clamp, ease } from "./math";

/** Something is open in front of the page: it, or the browser, handles the wheel. */
const OPEN = 'dialog[open], [role="dialog"], details[data-pop][open]';
const FIELDS = "select, textarea, input, [contenteditable]";

/** One click of a mouse wheel. Browsers report those as multiples of 120; trackpads and free-spinning wheels send anything. */
const isNotch = (e: WheelEvent) => e.deltaMode !== 0 || ((e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY || 1) % 120 === 0;

/** The pointer is over a part of the page that scrolls up and down by itself. */
function overScroller(e: WheelEvent) {
  for (let el = e.target as Element | null; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
}

const isLocked = () => [document.documentElement, document.body].some((el) => getComputedStyle(el).overflowY === "hidden");

/** Eases mouse-wheel notches on every page. Everything else (touch, trackpads, keys, scrollbar) stays with the browser. */
export function SmoothScroll() {
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const listeners = new AbortController();
    const { signal } = listeners;
    let at = 0; // where the page is, with the fraction scrollY may round off
    let target = 0;
    let frame = 0;
    let then = 0;
    let trackpad = -Infinity; // time of the last wheel event that was not a notch

    const stop = () => { cancelAnimationFrame(frame); frame = 0; };
    // A link, Back/Forward, a script or a page that got shorter has moved the page meanwhile.
    const movedAway = () => Math.abs(scrollY - at) > 2;
    const go = (top: number) => scrollTo({ top: (at = top), behavior: "instant" });

    const step = (now: number) => {
      frame = 0;
      if (movedAway()) return;
      const left = target - at;
      const move = Math.max(1, Math.abs(left) * ease(clamp(now - then, 1, 55), 79));
      then = now;
      if (Math.abs(left) <= Math.max(1.2, move)) return go(target);
      go(at + Math.sign(left) * move);
      frame = requestAnimationFrame(step);
    };

    const onWheel = (e: WheelEvent) => {
      if (!isNotch(e)) trackpad = e.timeStamp;
      if (
        e.defaultPrevented || !e.cancelable || reduce.matches || !e.deltaY || e.deltaX || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey ||
        e.timeStamp - trackpad < 100 || document.querySelector(OPEN) || (e.target as Element).closest?.(FIELDS) || overScroller(e) || isLocked()
      ) return stop();
      const delta = e.deltaY * [1, 36, innerHeight][e.deltaMode];
      if (!frame || movedAway()) at = target = scrollY;
      else if ((target - at) * delta < 0) target = at; // turning back starts from here, not from the old destination
      const end = document.documentElement.scrollHeight - innerHeight;
      const next = clamp(target + delta, 0, end);
      if (Math.abs(next - at) < 1) return stop(); // already at the end of the page
      e.preventDefault();
      target = next;
      if (frame) return;
      then = performance.now();
      frame = requestAnimationFrame(step);
    };

    addEventListener("wheel", onWheel, { passive: false, signal });
    for (const type of ["keydown", "pointerdown", "touchstart", "resize", "popstate", "hashchange"]) addEventListener(type, stop, { passive: true, signal });
    return () => { stop(); listeners.abort(); };
  }, []);
  return null;
}
