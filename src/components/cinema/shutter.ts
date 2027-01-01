/** A page that takes longer than this to arrive appears by itself: the shutter must not hold the screen dark. */
const LONGEST_WAIT = 600;

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || !document.documentElement.animate;

/** Plays to the end and keeps the last frame. Also resolves when it is cut short. */
const play = (el: Element, frames: Keyframe[], duration: number, easing = "ease-out") =>
  el.animate(frames, { duration, easing, fill: "both" }).finished.catch(() => {});

function overlay() {
  const screen = document.createElement("div");
  screen.className = "sh-screen";
  screen.ariaHidden = "true";
  screen.innerHTML = '<div class="sh-curtain"></div><div class="sh-focus"><i></i><i></i><i></i><i></i></div><div class="sh-blade"></div><div class="sh-light"></div>';
  const [curtain, focus, blade, light] = screen.children;
  return {
    screen,
    /** The frame closes in and locks. */
    focus: () => Promise.all([
      play(curtain, [{ opacity: 0 }, { opacity: 0.19 }], 155),
      play(focus, [{ opacity: 0, transform: "scale(1.42)" }, { opacity: 1, transform: "scale(.95)", offset: 0.55 }, { opacity: 1, transform: "none", offset: 0.73 }, { opacity: 1, transform: "none" }], 155),
    ]),
    close() {
      void play(focus, [{ opacity: 1 }, { opacity: 0 }], 48);
      return play(blade, [{ transform: "translateY(-101%)" }, { transform: "none" }], 65, "cubic-bezier(.48,0,.8,.55)");
    },
    open: () => Promise.all([
      play(blade, [{ transform: "none" }, { transform: "translateY(101%)" }], 78),
      play(curtain, [{ opacity: 0.19 }, { opacity: 0 }], 160),
      play(light, [{ opacity: 0 }, { opacity: 0.68, offset: 0.27 }, { opacity: 0 }], 225),
    ]),
  };
}

/** The camera shutter over the page: autofocus, a blade across the picture, then the new frame tears in (capture.css). */
export const shutter = {
  busy: false,

  /** Closes the shutter, makes the change (a promise is waited for, but not for long), opens again. Focuses on `subject`, or the middle of the screen. False when one is already running. */
  async capture(change: () => void | Promise<void>, subject?: Element): Promise<boolean> {
    if (shutter.busy) return false;
    if (still()) {
      await change();
      return true;
    }
    shutter.busy = true;
    const { screen, focus, close, open } = overlay();
    if (subject) {
      const { left, top, width, height } = subject.getBoundingClientRect();
      const frame = screen.querySelector<HTMLElement>(".sh-focus")!;
      frame.style.left = `${left + width / 2}px`;
      frame.style.top = `${top + height / 2}px`;
    }
    // Leaving the page, or coming back to it with Back, must never show the shutter closed.
    const leaving = new AbortController();
    const remove = () => screen.remove();
    for (const type of ["pagehide", "pageshow", "popstate"]) addEventListener(type, remove, { signal: leaving.signal });
    try {
      document.body.append(screen);
      await focus();
      await close();
      const make = () => Promise.race([change(), new Promise((done) => setTimeout(done, LONGEST_WAIT))]);
      let tear: ViewTransition | undefined;
      if (document.startViewTransition) {
        tear = document.startViewTransition(make);
        tear.finished.catch(() => {});
        await tear.ready.catch(() => {});
        await tear.updateCallbackDone.catch(() => {});
      } else await make();
      await Promise.all([open(), tear?.finished.catch(() => {})]);
    } finally {
      leaving.abort();
      remove();
      shutter.busy = false;
    }
    return true;
  },
};
