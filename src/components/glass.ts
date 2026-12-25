import type { PointerEvent } from "react";

/** For `.glass` buttons: the highlight follows the mouse. */
export const glassLight = {
  onPointerMove: (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--gx", `${((e.clientX - left) / width) * 100}%`);
    e.currentTarget.style.setProperty("--gy", `${((e.clientY - top) / height) * 100}%`);
  },
  onPointerLeave: (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.removeProperty("--gx");
    e.currentTarget.style.removeProperty("--gy");
  },
};
