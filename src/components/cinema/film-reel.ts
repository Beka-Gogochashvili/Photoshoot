import { joinOpacity, ringPlace } from "@/components/cinema/film-place";
import { clamp, ease, smooth } from "@/components/cinema/math";
import { joinScene, type Frame } from "@/components/cinema/scene";
import { shutter } from "@/components/cinema/shutter";
import { ringIndex } from "@/lib/ring";

/** Where a sleeve stands on the arc, `d` sleeves from the middle. `speed` (-1 to 1) leans and lifts it; `mx`, `my` turn the middle one to the pointer. */
export function sleevePose(d: number, spread: number, speed = 0, mx = 0, my = 0) {
  const a = Math.abs(d);
  const energy = Math.abs(speed);
  const front = 1 - smooth(a);
  const angle = d * 17.6 * spread;
  const theta = (angle * Math.PI) / 180;
  const lean = 2.8 * Math.min(2, a) * Math.sign(d) + speed * 10;
  const size = (0.74 + 0.26 * spread) * (1 - 0.038 * smooth(a) - 0.035 * smooth(a - 1) + 0.025 * energy);
  const side = clamp(d + speed * 0.82 + mx * 0.85 * front, -1, 1); // which edge faces us
  const thick = 1 + 1.577 * energy;
  return {
    transform: `translate(-50%, -50%) translate(${412 * Math.sin(theta)}%, ${66.3 * 4.12 * (1 - Math.cos(theta)) + 10 * (1 - spread)}%) rotate(${angle}deg) perspective(1100px) rotateY(${lean}deg) rotateX(${energy * 7}deg) rotateZ(${mx * 2.6 * front}deg) rotateY(${mx * 10 * front}deg) rotateX(${-my * 8 * front}deg) scale(${size})`,
    zIndex: Math.round(100 - 10 * a),
    // The further from the middle, the darker.
    dim: (0.23 * smooth(a) + 0.15 * smooth(a - 1)).toFixed(3),
    /** The thickness, drawn once at rest (film.css) and slanted and stretched from there. */
    base: `matrix(1, 0, ${(-0.58 * side * thick).toFixed(4)}, ${thick.toFixed(4)}, 0, 0)`,
    flank: `translateX(${side < 0 ? "calc(100cqw + 2px)" : "0px"}) matrix(${(-side * thick).toFixed(4)}, ${(thick / 0.58).toFixed(4)}, 0, 1, 0, 0)`,
  };
}

/** Writing the same value again would still make the browser check the styles. */
const setInert = (el: HTMLElement, inert: boolean) => { if (el.inert !== inert) el.inert = inert; };

type Options = {
  /** Turn left over from an earlier visit to the page. */
  offset: number;
  inks: string[];
  /** Another sleeve is in the middle. */
  onIndex: (i: number) => void;
  /** The carousel has come to rest on this sleeve. */
  onRest: (i: number) => void;
  /** This sleeve's negatives are about to slide out. */
  onPrint: (i: number) => void;
  /** The preview is about to open: fill it now. `photo` is the sleeve's picture. */
  onOpen: (i: number, photo: HTMLImageElement) => void;
};

/**
 * Movement of the film sleeves: page scroll, buttons, keys, drag, swipe and sideways wheel share one position.
 * It writes to the elements directly, so React only renders when another sleeve reaches the middle.
 */
export function createReel(tube: HTMLElement, dialog: HTMLDialogElement, { offset, inks, onIndex, onRest, onPrint, onOpen }: Options) {
  const scene = joinScene(tube);
  const stage = tube.closest<HTMLElement>("[data-hero-stage]")!;
  const fan = tube.querySelector<HTMLElement>("[data-fan]")!;
  const films = [...fan.querySelectorAll<HTMLElement>(".fr-film")];
  // Layers of a sleeve that change while it moves. They only move or fade, so its picture is never drawn again.
  const layer = (name: string) => films.map((film) => film.querySelector<HTMLElement>(name)!);
  const [shades, gleams, bases, flanks] = [".fr-shade", ".fr-gleam", ".fr-base", ".fr-flank"].map(layer);
  const name = tube.querySelector<HTMLElement>(".fr-place")!;
  const controls = stage.querySelectorAll<HTMLElement>(".fr-control");
  const tag = stage.querySelector<HTMLElement>(".fr-tag")!;
  const count = films.length;
  const listeners = new AbortController();
  const { signal } = listeners;
  /** Sleeves turned by the page scroll. A single sleeve stays where it is. */
  const roll = () => (count > 1 ? scene.roll() : 0);
  const photo = (i: number) => films[i].querySelector<HTMLImageElement>(".fr-photo")!;
  const strip = (i: number) => films[i].querySelector<HTMLElement>(".fr-strip");

  let position: number | null = null;
  let index = -1;
  let rested = -1;
  let selected = -1;
  let speed = 0;
  let spread = 0;
  let past = 0;
  let reduce = false;
  let rolled = 0;
  let range = 0;
  let width = 1;
  // Where the pointer is on the screen (-1 to 1), and how far the middle sleeve has followed it.
  let tx = 0, ty = 0, mx = 0, my = 0;
  // Once the page has loaded, the sleeves stand unseen behind the closed lens, so their first drawing does not hold up its opening.
  let ready = false;
  let posed = "";
  let restTimer = 0;
  let printTimer = 0;
  let opener: HTMLElement | null = null;
  let drag: { x: number; y: number; base: number; lastX: number; lastTime: number; velocity: number; moved: boolean } | null = null;
  let dragged = false;

  function draw(f: Frame) {
    const first = position === null;
    const turn = count > 1 ? f.roll : 0;
    // A resize changes what the scroll position means. The sleeve in the middle stays; only a real scroll turns the carousel.
    if (range !== scene.range()) {
      if (!first) offset += rolled - turn;
      range = scene.range();
      restLater(150);
    } else if (turn !== rolled || f.spread !== spread) {
      if (selected >= 0) retract();
      restLater(150);
    }
    rolled = turn;
    ({ spread, past, reduce } = f);
    const target = turn + offset;
    const from = position ?? target;
    let at = drag?.moved ? target : from + (target - from) * ease(f.dt, 118);
    if (reduce) at = Math.round(target);
    else if (Math.abs(target - at) < 0.001) at = target;
    position = at;

    const rate = clamp(((at - from) * 1850) / f.dt, -1, 1);
    speed = reduce ? 0 : speed + (rate - speed) * ease(f.dt, Math.abs(rate) > Math.abs(speed) ? 52 : 148);
    const moving = !reduce && (Math.abs(target - at) > 0.001 || Math.abs(speed) > 0.002);
    if (!moving) speed = 0;
    const energy = Math.abs(speed);
    const gain = reduce || drag || spread < 0.95 || dialog.open ? 0 : 1 - energy;
    mx += (tx * gain - mx) * ease(f.dt, 115);
    my += (ty * gain - my) * ease(f.dt, 115);
    const following = Math.abs(tx * gain - mx) + Math.abs(ty * gain - my) > 0.002;

    fan.style.opacity = String(Math.max(ready ? 0.01 : 0, smooth((spread - 0.18) / 0.36)));
    setInert(fan, spread < 0.8);
    if (fan.inert) tag.hidden = true;
    // The point where the controls are gone (hero-blend.tsx).
    const shown = reduce ? 1 : 1 - clamp(smooth(past * 1.55) * 4);
    const faded = shown === 0;
    for (const control of controls) setInert(control, faded || (control === name && spread < 0.8));
    name.style.opacity = String(smooth((spread - 0.78) / 0.22) * shown);

    const middle = ringIndex(at, count);
    const changed = middle !== index;
    if (changed) {
      index = middle;
      fan.style.setProperty("--glow", inks[index]);
      document.getElementById("collections")?.style.setProperty("--spill", inks[index]);
      onIndex(index);
    }
    // While the hero scrolls away nothing turns, so there is nothing to write.
    const pose = [at, spread, speed, mx, my].join();
    if (pose !== posed) films.forEach((film, i) => {
      const d = ringPlace(i, at, count);
      const away = Math.abs(d) > 3.5;
      if (film.hidden !== away) film.hidden = away;
      const tab = i === index && spread > 0.98 ? 0 : -1;
      if (film.tabIndex !== tab) film.tabIndex = tab;
      if (film.hidden) return;
      const { transform, zIndex, dim, base, flank } = sleevePose(d, spread, speed, mx, my);
      film.style.transform = transform;
      film.style.zIndex = String(zIndex);
      film.style.opacity = String(joinOpacity(d, count));
      shades[i].style.opacity = dim;
      gleams[i].style.opacity = energy.toFixed(3);
      bases[i].style.transform = base;
      flanks[i].style.transform = flank;
    });
    posed = pose;
    // Keyboard focus travels with the middle.
    if (changed && films.includes(document.activeElement as HTMLElement)) films[index].focus({ preventScroll: true });

    cue(at);
    if (!moving && !drag && spread > 0.98 && index !== rested && Math.abs(at - Math.round(at)) < 0.001) {
      if (rested < 0) for (const i of films.keys()) photo(i).loading = "eager"; // the carousel is open: fetch the sleeves out of view
      onRest((rested = index));
    }
    return moving || following;
  }

  function restLater(ms: number) {
    clearTimeout(restTimer);
    restTimer = window.setTimeout(() => {
      if (drag?.moved || spread <= 0.98) return;
      offset = Math.round(roll() + offset) - roll();
      scene.request();
    }, ms);
  }

  function retract() {
    clearTimeout(printTimer);
    if (selected >= 0) {
      films[selected].ariaPressed = "false";
      strip(selected)?.removeAttribute("data-out");
    }
    selected = -1;
    fan.removeAttribute("data-printing");
  }

  /** Brings a sleeve to the middle and slides its negatives out; a second time, opens its preview. */
  function select(i: number) {
    if (shutter.busy || dialog.open || spread < 0.98) return;
    if (selected === i && strip(i)?.hasAttribute("data-out")) return open(films[i]);
    retract();
    clearTimeout(restTimer);
    const at = Math.round(position!);
    offset = at + ringPlace(i, at, count) - roll();
    selected = i;
    films[i].ariaPressed = "true";
    tag.hidden = true;
    onPrint(i);
    scene.request();
  }

  /** Once the chosen sleeve has settled in the middle: the snap, then its negatives. */
  function cue(at: number) {
    if (selected < 0 || index !== selected || Math.abs(at - Math.round(at)) > 0.025 || fan.hasAttribute("data-printing")) return;
    if (!strip(index)) {
      retract();
      open(films[index]); // no other photographs to show
      return;
    }
    fan.setAttribute("data-printing", "");
    shutter.snap(photo(index));
    printTimer = window.setTimeout(() => strip(selected)?.setAttribute("data-out", ""), reduce ? 0 : 85);
  }

  /** By whole sleeves, from where the carousel is heading, so quick presses add up. */
  function go(by: number) {
    if (shutter.busy || dialog.open) return;
    retract();
    clearTimeout(restTimer);
    if (spread < 0.98) return scene.enter();
    offset = Math.round(roll() + offset) + by - roll();
    scene.request();
  }

  async function change(make: () => void) {
    // The page may have been left while the shutter was closing.
    await shutter.capture(() => { if (!signal.aborted) make(); });
    if (!signal.aborted) scene.request();
  }

  function open(from: HTMLElement) {
    if (dialog.open || shutter.busy) return;
    opener = from;
    tag.hidden = true;
    onOpen(index, photo(index));
    void change(() => dialog.showModal());
  }

  const close = () => void change(() => dialog.close());
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); }, { signal });
  dialog.addEventListener("click", (e) => { if (e.target === dialog || (e.target as Element).closest("button")) close(); }, { signal });
  dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }), { signal });

  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reduce) return;
    tx = (e.clientX / innerWidth) * 2 - 1;
    ty = (e.clientY / innerHeight) * 2 - 1;
    if (spread > 0.8 && !drag) scene.request();
  }, { signal });
  stage.addEventListener("pointerleave", () => { tx = ty = 0; scene.request(); }, { signal });

  fan.addEventListener("click", (e) => {
    if (e.detail > 0 && dragged) return; // the end of a drag; keyboard clicks (detail 0) always count
    const i = films.indexOf((e.target as Element).closest<HTMLElement>(".fr-film")!);
    if (i >= 0) select(i);
  }, { signal });
  fan.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || shutter.busy) return;
    dragged = false;
    drag = { x: e.clientX, y: e.clientY, base: 0, lastX: e.clientX, lastTime: performance.now(), velocity: 0, moved: false };
  }, { signal });
  fan.addEventListener("pointermove", (e) => {
    if (drag && e.isPrimary) {
      if (!e.buttons) release(e); // let go outside the window
      else pull(e, drag);
    }
    const onMiddle = !drag && e.pointerType === "mouse" && (e.target as Element).closest(".fr-film") === films[index];
    tag.hidden = !onMiddle;
    if (!onMiddle) return;
    const text = (strip(index)?.hasAttribute("data-out") ? tag.dataset.view : tag.dataset.strip)!;
    if (tag.textContent !== text) tag.textContent = text;
    tag.style.translate = `${e.clientX + 12}px ${e.clientY + 12}px`;
  }, { signal });
  fan.addEventListener("pointerleave", () => { tag.hidden = true; }, { signal });
  fan.addEventListener("dragstart", (e) => e.preventDefault(), { signal });

  function pull(e: PointerEvent, d: NonNullable<typeof drag>) {
    const dx = d.x - e.clientX;
    if (!d.moved) {
      if (Math.abs(dx) <= 6 || Math.abs(dx) < Math.abs(d.y - e.clientY)) return;
      retract();
      clearTimeout(restTimer);
      fan.setPointerCapture(e.pointerId);
      d.base = position! - roll(); // from where the hand caught it, also in mid-turn
      d.moved = dragged = true;
    }
    const now = performance.now();
    d.velocity = (d.lastX - e.clientX) / Math.max(9, now - d.lastTime);
    d.lastX = e.clientX;
    d.lastTime = now;
    offset = d.base + dx / (width * 1.28);
    scene.request();
  }
  function release(e: PointerEvent) {
    if (!drag || !e.isPrimary) return;
    const { moved, lastTime, velocity } = drag;
    drag = null;
    // A cancelled touch became a page scroll: no momentum.
    const thrown = e.type !== "pointercancel" && performance.now() - lastTime < 90 ? velocity : 0;
    if (moved) go(clamp(Math.round(thrown * 0.78), -3, 3));
  }
  addEventListener("pointerup", release, { signal });
  addEventListener("pointercancel", release, { signal });

  // Not passive: a sideways wheel would also go back a page. Vertical scrolling is left to the page.
  fan.addEventListener("wheel", (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (shutter.busy) return;
    retract();
    offset += (e.deltaX * (e.deltaMode === 1 ? 18 : 1)) / (width * 1.25);
    scene.request();
    restLater(140);
  }, { signal, passive: false });

  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || shutter.busy || past > 0) return;
    // Forms (their buttons too), fields, open menus and dialogs keep their keys.
    if ((e.target as Element).closest?.("form, input, select, textarea, [contenteditable], dialog, [role=dialog], [role=menu], details[open], [aria-expanded=true]") || document.querySelector("dialog[open]")) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      go(e.key === "ArrowRight" ? 1 : -1);
    } else if (e.key === "Escape") retract();
    else if (e.key === "Enter" && e.target === document.body) select(index);
  }, { signal });

  const observer = new ResizeObserver(() => { width = films[Math.max(0, index)].offsetWidth || width; });
  observer.observe(fan);
  const prepare = () => { ready = true; scene.request(); };
  if (document.readyState === "complete") prepare();
  else addEventListener("load", prepare, { once: true, signal });
  scene.onFrame(draw);

  return {
    go,
    openPreview: () => open(name),
    /** Returns the turn, for the next visit. */
    destroy() {
      retract();
      clearTimeout(restTimer);
      listeners.abort();
      observer.disconnect();
      scene.leave();
      // An open preview would hold the scroll lock on the next page.
      if (dialog.open) dialog.close();
      return Math.round(offset);
    },
  };
}
