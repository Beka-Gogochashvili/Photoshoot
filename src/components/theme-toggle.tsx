"use client";

import { useSyncExternalStore } from "react";

export const THEME_KEY = "framespot:theme";
const EVENT = "framespot:theme";

/** Inline in <head>: applies the saved theme before first paint, so there is no flash. Dark is the default. */
export const themeScript = `try{if(localStorage.getItem("${THEME_KEY}")==="light")document.documentElement.dataset.theme="light"}catch(e){}`;

const isLight = () => document.documentElement.dataset.theme === "light";
const subscribe = (fn: () => void) => {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
};

/** Light-theme switch: the thumb stands left in the dark theme, right in the light one. */
export function ThemeToggle({ label }: { label: string }) {
  // Server snapshot is "dark"; the switch itself follows by CSS, so first paint is right either way.
  const light = useSyncExternalStore(subscribe, isLight, () => false);
  const toggle = () => {
    const next = isLight() ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <button type="button" aria-label={label} aria-pressed={light} onClick={toggle} className="theme-toggle inline-flex size-11 items-center justify-center">
      <span aria-hidden="true" className="theme-switch">
        <svg viewBox="0 0 24 24" className="theme-sun"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>
        <svg viewBox="0 0 24 24" className="theme-moon"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
      </span>
    </button>
  );
}
