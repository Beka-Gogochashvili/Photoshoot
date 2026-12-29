import { ringIndex, ringOffset } from "@/lib/ring";

const DURATION = 600;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

/** Where a card stands for its distance from the middle. collections.css (.cw-card) turns these into position, size and light. */
export function cardPlace(i: number, position: number, count: number) {
  const d = ringOffset(i, position, count);
  const a = Math.abs(d);
  const sign = Math.sign(d);
  return {
    vars: { "--near": sign * Math.min(a, 1), "--far": sign * Math.max(a - 1, 0), "--dist": a },
    depth: a < 0.5 ? "center" : a < 1.5 ? "near" : "far",
    side: d > 0 ? "right" : "left",
  };
}

/**
 * Movement of the Collections cards: buttons, keys, drag, swipe and sideways wheel share one continuous position.
 * It writes to the card elements directly, so React only renders when another collection reaches the middle.
 * It starts from the chosen card: Next keeps a page that was left, and starts its scripts again on return.
 */
export function createWalk(stage: HTMLElement, onActive: (i: number) => void) {
  const cards = [...stage.querySelectorAll<HTMLElement>(".cw-card")];
  const count = cards.length;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  const { signal } = listeners;
  let position = cards.findIndex((card) => card.getAttribute("aria-pressed") === "true");
  let target = position;
  let active = position;
  let frame = 0;
  let ignoreClickUntil = 0;
  let wheelTimer = 0;
  let wheelBase: number | null = null;
  let down: { id: number; x: number; y: number; base: number; lastX: number; lastTime: number; velocity: number; active: boolean } | null = null;

  /** Drag distance that moves the row by one card. */
  const travel = () => Math.max(125, cards[0].offsetWidth * 0.83);

  function render() {
    cards.forEach((card, i) => {
      const { vars, depth, side } = cardPlace(i, position, count);
      for (const [name, value] of Object.entries(vars)) card.style.setProperty(name, String(value));
      card.dataset.depth = depth;
      card.dataset.side = side;
    });
    const i = ringIndex(position, count);
    if (i !== active) onActive((active = i));
  }

  function stopWheel() {
    clearTimeout(wheelTimer);
    wheelBase = null;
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
    const start = performance.now();
    const tick = (now: number) => {
      const t = clamp((now - start) / DURATION, 0, 1);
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
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, base: position, lastX: e.clientX, lastTime: performance.now(), velocity: 0, active: false };
  }, { signal });

  stage.addEventListener("pointermove", (e) => {
    if (!down || down.id !== e.pointerId) return;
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
    if (now > down.lastTime) down.velocity = 0.5 * down.velocity + (0.5 * (e.clientX - down.lastX)) / (now - down.lastTime);
    down.lastX = e.clientX;
    down.lastTime = now;
    if (!reduce.matches) follow(down.base - clamp(dx / travel(), -2.2, 2.2));
  }, { signal });

  function release(e: PointerEvent, cancelled: boolean) {
    if (!down || down.id !== e.pointerId) return;
    const d = down;
    down = null;
    if (!d.active) return;
    stage.classList.remove("is-dragging");
    if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    ignoreClickUntil = performance.now() + 250;
    const dx = d.lastX - d.x;
    const base = Math.round(d.base);
    if (cancelled) return animate(Math.round(position));
    if (reduce.matches) return animate(base + (Math.abs(dx) > 35 ? -Math.sign(dx) : 0));
    const velocity = performance.now() - d.lastTime < 95 ? d.velocity : 0;
    let next = Math.round(position - clamp((velocity * 110) / travel(), -0.8, 0.8));
    if (Math.abs(dx) > 44 && next === base) next -= Math.sign(dx);
    animate(next);
  }
  stage.addEventListener("pointerup", (e) => release(e, false), { signal });
  stage.addEventListener("pointercancel", (e) => release(e, true), { signal });
  // A touch starts out captured by the card under the finger. Losing that one is our own doing, when the stage takes over.
  stage.addEventListener("lostpointercapture", (e) => { if (e.target === stage) release(e, true); }, { signal });
  stage.addEventListener("pointerleave", () => { if (down && !down.active) down = null; }, { signal });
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
    const base = (wheelBase ??= Math.round(position));
    const pixels = delta * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? stage.clientWidth : 1);
    if (!reduce.matches) follow(position + clamp(pixels / travel(), -0.9, 0.9));
    wheelTimer = window.setTimeout(() => {
      const to = Math.round(position);
      animate(to === base ? base + Math.sign(delta) : to);
    }, 120);
  }, { signal, passive: false });

  reduce.addEventListener("change", () => {
    if (!reduce.matches) return;
    cancelAnimationFrame(frame);
    position = target;
    render();
  }, { signal });

  // The chosen card leans towards a mouse. collections.css decides when that shows.
  stage.addEventListener("pointermove", (e) => {
    const card = cards[active];
    if (e.pointerType !== "mouse" || e.buttons || !card.contains(e.target as Node)) return;
    const box = card.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    card.style.setProperty("--rx", `${(0.5 - y) * 5}deg`);
    card.style.setProperty("--ry", `${(x - 0.5) * 7}deg`);
    card.style.setProperty("--lx", `${x * 100}%`);
  }, { signal });

  render(); // a move cut short by leaving the page settles here

  return {
    step,
    select,
    destroy() {
      if (stage.dataset.reveal === "in") stage.dataset.entered = ""; // the entrance must not play again on return
      stage.classList.remove("is-dragging");
      listeners.abort();
      cancelAnimationFrame(frame);
      stopWheel();
    },
  };
}
