"use client";

import { useEffect, useRef } from "react";
import { clamp, smooth } from "./math";
import { joinScene } from "./scene";

/**
 * Hands the hero over to Collections: the picture steps back and fades into the next section's ground.
 * It also tells the header, which floats over the whole page, how far the hero has gone (nav.css).
 */
export function HeroBlend() {
  const inside = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const scene = joinScene(inside.current!);
    const tube = scene.root.querySelector<HTMLElement>(".fr-tube")!;
    const fan = tube.querySelector<HTMLElement>("[data-fan]")!;
    const veil = scene.root.querySelector<HTMLElement>("[data-veil]")!;
    const controls = [...scene.root.querySelectorAll<HTMLElement>(".fr-control")].filter((control) => !tube.contains(control));
    let last = -1;
    scene.onFrame(({ past, reduce }) => {
      const x = reduce ? 0 : smooth(past * 1.55);
      if (x === last) return;
      last = x;
      // Written on the elements themselves: variables on the stage would restyle everything in the hero on every frame.
      const shown = 1 - clamp(x * 4);
      tube.style.scale = fan.style.scale = String(1 - 0.052 * x);
      // The hero's own ground rises over the picture. It looks the same as fading the picture out with a mask, which has to be drawn again on every frame.
      veil.style.transform = `scaleY(${clamp(x * 3)})`;
      veil.style.opacity = String(1 - shown);
      for (const control of controls) control.style.opacity = String(shown);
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
