"use client";

import { useEffect, useRef } from "react";
import { clamp, smooth } from "./math";
import { joinScene } from "./scene";

/**
 * Hands the hero over to Collections: the picture steps back and fades into the next section's ground (film.css reads the
 * variables). It also tells the header, which floats over the whole page, how far the hero has gone (nav.css).
 */
export function HeroBlend() {
  const inside = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const scene = joinScene(inside.current!);
    const { style } = scene.root.querySelector<HTMLElement>("[data-hero-stage]")!;
    let last = -1;
    scene.onFrame(({ past, reduce }) => {
      const x = reduce ? 0 : smooth(past * 1.55);
      if (x === last) return;
      last = x;
      style.setProperty("--pull", `${1 - 0.052 * x}`);
      style.setProperty("--fade", `${100 - 56 * clamp(x * 3)}%`);
      style.setProperty("--controls", `${1 - clamp(x * 4)}`);
    });

    // The hero is the first thing on the page, so once it no longer meets the screen below this line, it is above it.
    const header = document.querySelector<HTMLElement>(".site-top")!;
    const watch = (line: string, state: "float" | "ink") => {
      const observer = new IntersectionObserver(([entry]) => header.toggleAttribute(`data-${state}`, !entry.isIntersecting), { rootMargin: `-${line} 0px 0px` });
      observer.observe(scene.root);
      return () => { observer.disconnect(); header.removeAttribute(`data-${state}`); };
    };
    const stops = [watch("80px", "float"), watch("28%", "ink")];

    return () => { stops.forEach((stop) => stop()); scene.leave(); };
  }, []);

  return <span ref={inside} hidden />;
}
