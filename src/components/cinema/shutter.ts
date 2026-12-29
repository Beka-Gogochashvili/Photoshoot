/** Slices of the photograph that jump aside in a snap: top and bottom in %, and the side they go to. */
const SLICES = [[24, 32, 1], [39, 41, -1], [57, 69, -1], [75, 78, 1]];
/** A page that does not arrive must not stay behind the shutter. */
const LONGEST_WAIT = 1800;

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || !document.documentElement.animate;

/** Plays to the end and keeps the last frame. Also resolves when it is cut short. */
const play = (el: Element, frames: Keyframe[], duration: number, easing = "ease") =>
  el.animate(frames, { duration, easing, fill: "both" }).finished.catch(() => {});

function overlay() {
  const screen = document.createElement("div");
  screen.className = "sh-screen";
  screen.ariaHidden = "true";
  screen.innerHTML = '<div class="sh-curtain"></div><div class="sh-focus"><i></i><i></i><i></i><i></i></div><div class="sh-light"></div>';
  const [curtain, focus, light] = screen.children;
  return {
    /** An open dialog covers everything outside it, so the shutter goes inside. */
    mount: () => (document.querySelector("dialog[open]") ?? document.body).append(screen),
    close: () => Promise.all([
      play(curtain, [{ opacity: 0 }, { opacity: 0.08, offset: 0.52 }, { opacity: 0.34 }], 175, "ease-in"),
      play(focus, [{ opacity: 0, transform: "scale(1.55)" }, { opacity: 1, transform: "scale(.88)", offset: 0.5 }, { opacity: 0.94, transform: "scale(1)", offset: 0.85 }, { opacity: 0, transform: "scale(1)" }], 175, "ease-out"),
    ]),
    open: () => Promise.all([
      play(curtain, [{ opacity: 0.34 }, { opacity: 0 }], 355, "ease-out"),
      play(light, [{ opacity: 0 }, { opacity: 0.55, offset: 0.21 }, { opacity: 0 }], 310, "ease-out"),
    ]),
    remove() {
      screen.remove();
      for (const part of screen.children) for (const animation of part.getAnimations()) animation.cancel();
    },
  };
}

/** Camera shutter over the page, and the displaced-slices glitch on one photograph. */
export const shutter = {
  busy: false,

  /** Glitch on this photo alone: parts of the picture itself, in its own crop, jump aside and settle. Its parent must be positioned. */
  snap(img: HTMLImageElement | null) {
    if (!img?.naturalWidth || still()) return;
    const { objectPosition, objectFit } = getComputedStyle(img);
    const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = img;
    const shift = Math.min(32, Math.max(9, width * 0.047));
    const layer = document.createElement("span");
    layer.className = "sh-snap";
    layer.ariaHidden = "true";
    img.parentElement!.append(layer);
    const parts = SLICES.map(([from, to, sign], i) => {
      const slice = document.createElement("span");
      Object.assign(slice.style, {
        left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`,
        background: `url("${img.currentSrc}") ${objectPosition} / ${objectFit === "contain" ? "contain" : "cover"} no-repeat`,
        clipPath: `inset(${from}% 0 ${100 - to}% 0)`,
        filter: sign > 0 ? "sepia(.4) brightness(1.26)" : "saturate(.75) hue-rotate(18deg) brightness(1.15)",
      });
      layer.append(slice);
      const out = `${shift * sign}px`;
      const back = `${-0.42 * shift * sign}px`;
      return play(slice, [
        { opacity: 0, translate: "0px" },
        { opacity: 0.94, translate: out, offset: 0.16 },
        { opacity: 0.86, translate: out, offset: 0.42 },
        { opacity: 0.72, translate: back, offset: 0.51 },
        { opacity: 0.62, translate: back, offset: 0.69 },
        { opacity: 0, translate: "0px" },
      ], 210 + i * 19, "linear");
    });
    parts.push(play(layer, [{ background: "transparent" }, { background: "rgb(255 213 159 / .16)", offset: 0.23 }, { background: "transparent" }], 240));
    void Promise.all(parts).then(() => layer.remove());
  },

  /** Closes the shutter, makes the change (waits for it), opens again. False when one is already running. */
  async capture(change: () => void | Promise<void>): Promise<boolean> {
    if (shutter.busy) return false;
    if (still()) {
      await change();
      return true;
    }
    shutter.busy = true;
    const screen = overlay();
    // Leaving the page, or coming back to it with Back, must never show the shutter closed.
    const leaving = new AbortController();
    addEventListener("pagehide", screen.remove, { signal: leaving.signal });
    addEventListener("pageshow", screen.remove, { signal: leaving.signal });
    try {
      screen.mount();
      await screen.close();
      let arrival = undefined as void | Promise<void>;
      let tear: ViewTransition | undefined;
      const make = () => {
        arrival = change();
        if (arrival) tear?.skipTransition(); // another page: the tear is for changes in place
        else screen.mount(); // a dialog may have opened or closed
      };
      if (document.startViewTransition) {
        tear = document.startViewTransition(make);
        tear.finished.catch(() => {});
        await tear.ready.catch(() => {});
        await tear.updateCallbackDone;
      } else make();
      if (arrival) {
        await Promise.race([arrival, new Promise((done) => setTimeout(done, LONGEST_WAIT))]);
        screen.mount();
      }
      shutter.snap(document.querySelector("dialog[open] img"));
      await Promise.all([screen.open(), tear?.finished.catch(() => {})]);
    } finally {
      leaving.abort();
      screen.remove();
      shutter.busy = false;
    }
    return true;
  },
};
