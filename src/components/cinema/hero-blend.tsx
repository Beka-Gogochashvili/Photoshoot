"use client";

import { useEffect, useRef } from "react";
import { clamp, smooth } from "./math";
import { joinScene } from "./scene";

const WARM_AFTER = 600;
const WARM_FOR = 1200;

/**
 * On a first visit the graphics card prepares every kind of drawing when it first comes on screen, which froze the way into the Collections.
 * So the Collections and the veil are drawn once ahead, on screen but too faint to see, while the lens is closed. The first input or scroll ends it.
 */
function warmUp(veil: HTMLElement) {
  const next = document.getElementById("collections");
  const row = next?.querySelector<HTMLElement>(".cw-stage");
  const input = new AbortController();
  let timer = 0;
  const stop = () => {
    input.abort();
    clearTimeout(timer);
    if (!next?.hasAttribute("data-warm")) return;
    next.removeAttribute("data-warm");
    for (const name of ["opacity", "translate", "pointer-events"]) next.style.removeProperty(name);
    delete row!.dataset.entered;
    veil.style.transform = "scaleY(0)";
    veil.style.opacity = "0";
  };
  const start = () => {
    if (!next || !row || scrollY > 0 || row.dataset.reveal === "in") return stop();
    next.dataset.warm = "";
    row.dataset.entered = ""; // shown without its entrance, which is still to come
    next.style.translate = `0 ${-next.getBoundingClientRect().top}px`;
    veil.style.transform = "scaleY(.5)";
    next.style.opacity = veil.style.opacity = "0.001";
    next.style.pointerEvents = "none";
    timer = window.setTimeout(stop, WARM_FOR);
  };
  const wait = () => { timer = window.setTimeout(start, WARM_AFTER); };
  for (const type of ["scroll", "pointerdown", "keydown", "click", "resize"]) addEventListener(type, stop, { capture: true, passive: true, signal: input.signal });
  if (document.readyState === "complete") wait();
  else addEventListener("load", wait, { signal: input.signal });
  return stop;
}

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

    const stopWarmUp = warmUp(veil);

    return () => { stopWarmUp(); stops.forEach((stop) => stop()); scene.leave(); };
  }, []);

  return <span ref={inside} hidden />;
}
