/** What a horizontal drag must cover before it counts as one; anything less is a click. */
const SLOP = 7;

/**
 * Lets a mouse drag a native scroll row, with or without snap points (touch and trackpads already can). Use as the row's `ref`.
 * The same feel as the Collections walk: the row follows the hand, a flick carries it on, and the click that ends a drag opens nothing.
 */
export function dragScroll(row: HTMLElement) {
  const listeners = new AbortController();
  const { signal } = listeners;
  let down: { id: number; x: number; y: number; left: number; from: number; lastX: number; lastTime: number; velocity: number; active: boolean } | null = null;
  let ignoreClickUntil = 0;
  let settling = 0;

  /** Every place the row can rest, from its snapping children. */
  const stops = () => {
    const cards = [...row.children] as HTMLElement[];
    const end = row.scrollWidth - row.clientWidth;
    const at = cards.filter((card) => getComputedStyle(card).scrollSnapAlign !== "none").map((card) => Math.min(card.offsetLeft - cards[0].offsetLeft, end));
    return at.filter((left, i) => left !== at[i - 1]);
  };
  const nearest = (at: number[], left: number) => at.reduce((best, stop, i) => (Math.abs(stop - left) < Math.abs(at[best] - left) ? i : best), 0);
  const snapAgain = () => { clearTimeout(settling); if (!down?.active) row.style.scrollSnapType = ""; };

  row.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, left: 0, from: 0, lastX: e.clientX, lastTime: performance.now(), velocity: 0, active: false };
  }, { signal });

  row.addEventListener("pointermove", (e) => {
    if (!down || down.id !== e.pointerId) return;
    const dx = e.clientX - down.x;
    if (!down.active) {
      if (Math.abs(dx) < SLOP || Math.abs(dx) < Math.abs(e.clientY - down.y)) return;
      clearTimeout(settling);
      Object.assign(down, { active: true, x: e.clientX, left: row.scrollLeft, from: nearest(stops(), row.scrollLeft) });
      row.setPointerCapture(e.pointerId);
      row.style.scrollSnapType = "none";
      row.dataset.dragging = "";
      return;
    }
    const now = performance.now();
    if (now > down.lastTime) down.velocity = 0.5 * down.velocity + (0.5 * (e.clientX - down.lastX)) / (now - down.lastTime);
    down.lastX = e.clientX;
    down.lastTime = now;
    row.scrollTo({ left: down.left - dx, behavior: "instant" });
  }, { signal });

  const release = (e: PointerEvent) => {
    if (!down || down.id !== e.pointerId) return;
    const d = down;
    down = null;
    if (!d.active) return;
    delete row.dataset.dragging;
    ignoreClickUntil = performance.now() + 250;
    const at = stops();
    const moved = row.scrollLeft - d.left;
    const velocity = performance.now() - d.lastTime < 95 ? d.velocity : 0;
    let to = nearest(at, row.scrollLeft - velocity * 220);
    if (to === d.from && Math.abs(moved) > 44) to = Math.max(0, Math.min(at.length - 1, to + Math.sign(moved)));
    row.scrollTo({ left: at[to] ?? row.scrollLeft - velocity * 220, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    settling = window.setTimeout(snapAgain, 900); // for a row that was already there, and browsers without scrollend
  };
  row.addEventListener("pointerup", release, { signal });
  row.addEventListener("pointercancel", release, { signal });
  row.addEventListener("lostpointercapture", release, { signal });
  row.addEventListener("pointerleave", () => { if (down && !down.active) down = null; }, { signal });
  row.addEventListener("scrollend", snapAgain, { signal });
  row.addEventListener("dragstart", (e) => e.preventDefault(), { signal });
  // Keyboard clicks (detail 0) always count.
  row.addEventListener("click", (e) => {
    if (e.detail > 0 && performance.now() < ignoreClickUntil) { e.stopPropagation(); e.preventDefault(); }
  }, { signal, capture: true });

  return () => {
    listeners.abort();
    clearTimeout(settling);
    delete row.dataset.dragging;
    row.style.scrollSnapType = "";
  };
}
