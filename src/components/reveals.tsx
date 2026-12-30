"use client";

import { useEffect } from "react";

/**
 * Scroll reveal: blocks marked `data-reveal=""` on this page fade up once as they enter the screen (looks and timing in globals.css).
 * The server sends them visible. Only blocks still below the screen are hidden here, so nothing seen ever flashes and
 * the page stays complete without JavaScript.
 */
export function Reveals() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        const block = target as HTMLElement;
        if (block.closest("[data-warm]")) continue; // not really on screen (hero-blend.tsx)
        if (isIntersecting) {
          block.dataset.reveal = "in";
          observer.unobserve(block);
        } else if (boundingClientRect.top >= innerHeight) block.dataset.reveal = "wait";
      }
      // The tall top margin counts everything above the line as seen: after a jump to the end, scrolling back up hides nothing.
    }, { rootMargin: "99999px 0px -10% 0px" });
    document.querySelectorAll('[data-reveal]:not([data-reveal="in"])').forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, []);
  return null;
}
