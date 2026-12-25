import { ringIndex, ringOffset } from "@/lib/ring";

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

/** Where a card stands for its distance from the middle. globals.css (.at-card) turns these into position, turn, size and light. */
export function cardPlace(i: number, position: number, count: number) {
  const d = ringOffset(i, position, count);
  const a = Math.abs(d);
  const sign = Math.sign(d);
  return {
    vars: { "--near": sign * Math.min(a, 1), "--far": sign * Math.max(a - 1, 0), "--dist": a },
    depth: a < 0.5 ? "center" : a < 1.92 ? "side" : "back", // "back" is behind the others: not seen, not clickable
    side: d > 0 ? "right" : "left",
  };
}

/**
 * Movement of the atmosphere cards: buttons, keys, drag, swipe and sideways wheel share one continuous position.
 * It writes to the card elements directly, so React only renders when another atmosphere reaches the middle.
 * Its timing and drag rules are the approved ones for this section and differ from collections-walk.ts.
 */
export function createDrift(stage: HTMLElement, start: number, onActive: (i: number) => void) {
  const cards = [...stage.querySelectorAll<HTMLElement>(".at-card")];
  const count = cards.length;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const listeners = new AbortController();
  const { signal } = listeners;
  let position = start;
  let target = start;
  let active = start;
  let frame = 0;
  let ignoreClickUntil = 0;
  let wheelTimer = 0;
  let wheel: { base: number; moved: number } | null = null;
  let down: { id: number; x: number; y: number; base: number; lastX: number; lastTime: number; velocity: number; active: boolean } | null = null;

  /** Drag distance that moves the row by one card. */
  const travel = (min: number) => Math.max(min, stage.clientWidth * 0.27);

  function render() {
    cards.forEach((card, i) => {
      const { vars, depth, side } = cardPlace(i, position, count);
      for (const [name, value] of Object.entries(vars)) card.style.setProperty(name, String(value));
      card.dataset.depth = depth;
      card.dataset.side = side;
    });
    const i = ringIndex(position, count);
    if (i !== active) {
      restPhoto();
      onActive((active = i));
    }
  }

  /** The middle photo leans up to 5px towards the pointer; the card itself stays still. */
  function leanPhoto(e: PointerEvent) {
    if (e.pointerType !== "mouse" || !finePointer.matches || reduce.matches || Math.abs(position - target) > 0.01) return;
    const box = cards[active].getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) return restPhoto();
    cards[active].style.setProperty("--lean-x", `${x * 10}px`);
    cards[active].style.setProperty("--lean-y", `${y * 10}px`);
  }
  function restPhoto() {
    for (const card of cards) {
      card.style.removeProperty("--lean-x");
      card.style.removeProperty("--lean-y");
    }
  }

  function stopWheel() {
    clearTimeout(wheelTimer);
    wheel = null;
  }

  function animate(to: number) {
    stopWheel();
    cancelAnimationFrame(frame);
    target = to;
    const from = position;
    const distance = to - from;
    if (reduce.matches || Math.abs(distance) < 0.001) {
      position = to;
      render();
      return;
    }
    const duration = Math.min(700, 470 + Math.abs(distance) * 100);
    const startTime = performance.now();
    const tick = (now: number) => {
      const t = clamp((now - startTime) / duration, 0, 1);
      position = t < 1 ? from + distance * (1 - (1 - t) ** 3) : to;
      render();
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  /** From where the row is heading, so quick presses add up. */
  const step = (by: 1 | -1) => animate(Math.round(target) + by);
  const select = (i: number) => animate(Math.round(position + ringOffset(i, position, count)));

  /** The row follows the hand: whatever it was heading for no longer counts. */
  function follow(to: number) {
    position = to;
    target = Math.round(to);
    render();
  }

  stage.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return; // Alt+Left is the browser's Back
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "Home") select(0);
    else if (e.key === "End") select(count - 1);
    else return;
    e.preventDefault();
  }, { signal });

  stage.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    stopWheel();
    restPhoto();
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, base: position, lastX: e.clientX, lastTime: performance.now(), velocity: 0, active: false };
  }, { signal });

  stage.addEventListener("pointermove", (e) => {
    if (!down) return leanPhoto(e);
    if (down.id !== e.pointerId) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    if (!down.active) {
      if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) {
        down = null; // a vertical move belongs to the page
        return;
      }
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy)) return;
      cancelAnimationFrame(frame);
      down.base = position;
      down.active = true;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add("is-dragging");
    }
    const now = performance.now();
    if (now > down.lastTime) down.velocity = (e.clientX - down.lastX) / (now - down.lastTime);
    down.lastX = e.clientX;
    down.lastTime = now;
    if (!reduce.matches) follow(down.base - clamp(dx / travel(130), -1.25, 1.25));
  }, { signal });

  /** One card per drag: far enough or fast enough moves to the neighbour, anything less goes back. */
  function release(e: PointerEvent, cancelled: boolean) {
    if (!down || down.id !== e.pointerId) return;
    const d = down;
    down = null;
    if (!d.active) return;
    stage.classList.remove("is-dragging");
    if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    ignoreClickUntil = performance.now() + 150;
    const dx = d.lastX - d.x;
    const velocity = performance.now() - d.lastTime < 90 ? d.velocity : 0;
    const moves = !cancelled && (Math.abs(dx) > 42 || Math.abs(velocity) > 0.35);
    animate(moves ? Math.round(d.base) - Math.sign(dx) : Math.round(position));
  }
  stage.addEventListener("pointerup", (e) => release(e, false), { signal });
  stage.addEventListener("pointercancel", (e) => release(e, true), { signal });
  // A touch starts out captured by the card under the finger. Losing that one is our own doing, when the stage takes over.
  stage.addEventListener("lostpointercapture", (e) => { if (e.target === stage) release(e, true); }, { signal });
  stage.addEventListener("pointerleave", () => {
    restPhoto();
    if (down && !down.active) down = null;
  }, { signal });
  stage.addEventListener("dragstart", (e) => e.preventDefault(), { signal });
  // The click that ends a drag must not also pick a card. Keyboard clicks (detail 0) always count.
  stage.addEventListener("click", (e) => {
    if (e.detail > 0 && performance.now() < ignoreClickUntil) e.stopPropagation();
  }, { signal, capture: true });

  // Not passive: a sideways wheel would also go back a page. Vertical scrolling is left to the page.
  stage.addEventListener("wheel", (e) => {
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (e.ctrlKey || (!sideways && !e.shiftKey)) return;
    const delta = sideways ? e.deltaX : e.deltaY;
    if (!delta) return;
    e.preventDefault();
    clearTimeout(wheelTimer);
    cancelAnimationFrame(frame);
    restPhoto();
    const w = (wheel ??= { base: Math.round(position), moved: 0 });
    const by = (delta * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? stage.clientWidth : 1)) / travel(160);
    w.moved += by;
    if (!reduce.matches) follow(position + clamp(by, -0.85, 0.85));
    wheelTimer = window.setTimeout(() => {
      const to = Math.round(position);
      animate(to === w.base && Math.abs(w.moved) > 0.1 ? to + Math.sign(w.moved) : to);
    }, 120);
  }, { signal, passive: false });

  reduce.addEventListener("change", () => {
    if (!reduce.matches) return;
    cancelAnimationFrame(frame);
    restPhoto();
    position = target;
    render();
  }, { signal });

  return {
    step,
    select,
    destroy() {
      listeners.abort();
      cancelAnimationFrame(frame);
      stopWheel();
    },
  };
}
