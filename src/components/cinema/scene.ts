import { clamp, smooth } from "./math";

/** What every moving part of the hero needs to draw one frame. */
export type Frame = {
  now: number;
  /** Time since the last frame, 4–48ms. */
  dt: number;
  /** How open the lens is: 0 on arrival, 1 once the carousel is out. Reduced motion jumps from 0 to 1. */
  spread: number;
  /** Cards the page scroll has turned the carousel by (0–4). */
  roll: number;
  /** Screen heights scrolled past the pinned part of the hero: 0 while pinned, 1 once it has left. */
  past: number;
  reduce: boolean;
};
/** Draws one frame. Return true to be called again on the next one. */
type Draw = (frame: Frame) => boolean | void;

type Scene = {
  root: HTMLElement;
  add: (draw: Draw) => () => void;
  /** Ask for a frame (input changed, something needs drawing). */
  request: () => void;
  /** Scroll to the opened carousel. */
  enter: () => void;
  /** Turn from the page scroll, now. */
  roll: () => number;
  /** Pixels the hero stays pinned for. */
  range: () => number;
};

const scenes = new WeakMap<HTMLElement, { scene: Scene; users: number; destroy: () => void }>();

/**
 * The one scroll listener and frame loop of the hero (`data-hero`, holding the pinned `data-hero-stage`).
 * Its parts join from their own effects, in any order; the last one to leave takes the listeners along.
 */
export function joinScene(inside: Element) {
  const root = inside.closest<HTMLElement>("[data-hero]")!;
  let entry = scenes.get(root);
  if (!entry) scenes.set(root, (entry = { ...createScene(root), users: 0 }));
  const { scene, destroy } = entry;
  entry.users++;
  const drop: (() => void)[] = [];
  return {
    ...scene,
    /** Called every frame while joined. */
    onFrame(draw: Draw) {
      drop.push(scene.add(draw));
      scene.request();
    },
    leave() {
      drop.forEach((off) => off());
      if (--entry.users > 0) return;
      destroy();
      scenes.delete(root);
    },
  };
}

function createScene(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>("[data-hero-stage]")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const draws = new Set<Draw>();
  const listeners = new AbortController();
  const passive = { passive: true, signal: listeners.signal };
  let top = 0;
  let range = 1;
  let measured = false;
  let frame = 0;
  let last = 0;

  // Geometry is read here only, never while drawing.
  const measure = () => {
    const share = at();
    const before = range;
    top = root.getBoundingClientRect().top + scrollY;
    range = Math.max(1, root.offsetHeight - stage.offsetHeight);
    // The hero is as long as the window is tall: another window height must not close or turn what is on screen.
    if (measured && range !== before && share > 0 && share <= 1) scrollTo({ top: top + range * share, behavior: "instant" });
    measured = true;
    request();
  };
  const at = () => (scrollY - top) / range;
  const roll = () => clamp((at() - 0.32) / 0.62) * 4;

  function draw(now: number) {
    frame = 0;
    const p = clamp(at());
    const state: Frame = {
      now,
      dt: clamp(now - (last || now - 16.67), 4, 48),
      spread: reduce.matches ? +(p > 0.15) : smooth(p / 0.29),
      roll: roll(),
      past: Math.max(0, (scrollY - top - range) / innerHeight),
      reduce: reduce.matches,
    };
    last = now;
    let more = false;
    for (const part of draws) if (part(state)) more = true;
    if (more) request();
  }
  function request() {
    frame ||= requestAnimationFrame(draw);
  }

  const observer = new ResizeObserver(measure);
  observer.observe(root);
  observer.observe(stage);
  addEventListener("scroll", request, passive);
  addEventListener("resize", measure, passive);
  reduce.addEventListener("change", measure, { signal: listeners.signal });
  measure();

  const scene: Scene = {
    root,
    request,
    roll,
    range: () => range,
    add: (part) => { draws.add(part); return () => draws.delete(part); },
    enter: () => scrollTo({ top: top + range * 0.305, behavior: reduce.matches ? "instant" : "smooth" }),
  };
  return { scene, destroy: () => { cancelAnimationFrame(frame); observer.disconnect(); listeners.abort(); } };
}
