"use client";

import { useLayoutEffect } from "react";

// URL the latest link (push) navigation went to. Reload, Back/Forward and the first load are not pushes,
// so they keep the browser's own scroll restoration. Browsers without the Navigation API keep Next's default.
let pushedTo: string | null = null;
// Minimal shape of the Navigation API event (not yet in this TypeScript DOM lib).
type NavigateEvent = Event & { navigationType: string; destination: { url: string } };
if (typeof window !== "undefined" && "navigation" in window) {
  (window.navigation as EventTarget).addEventListener("navigate", (event) => {
    const e = event as NavigateEvent;
    if (e.navigationType === "push") pushedTo = e.destination.url;
    else if (e.navigationType !== "replace") pushedTo = null;
  });
}

/** Renders nothing. Mounted in the root layout so this module, and its listener above, loads before the first link click. */
export function LinkNavigationTracker() {
  return null;
}

/**
 * Opens a page at the very top when it is reached by a link. Next only resets scroll when the new
 * page's first element is out of view, so a link clicked near the top of a long list kept a small
 * offset and hid the preview notice and navbar. Runs before paint (no visible jump); hash links are left alone.
 */
export function OpenAtTop() {
  useLayoutEffect(() => {
    if (pushedTo !== location.href || location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    // Cleared after this commit, not now: StrictMode (dev) runs the effect twice in a row.
    queueMicrotask(() => { pushedTo = null; });
  }, []);
  return null;
}
