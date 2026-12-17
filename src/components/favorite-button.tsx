"use client";

import { useSyncExternalStore } from "react";

// shortcut: saved spaces live in this browser only (localStorage); move to the account once sign-in exists.
const KEY = "framespot:saved";
const EVENT = "framespot:saved";
const read = () => localStorage.getItem(KEY) ?? "[]";
const subscribe = (fn: () => void) => {
  window.addEventListener("storage", fn);
  window.addEventListener(EVENT, fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener(EVENT, fn);
  };
};

export function FavoriteButton({ slug, label }: { slug: string; label: string }) {
  const saved: string[] = JSON.parse(useSyncExternalStore(subscribe, read, () => "[]"));
  const on = saved.includes(slug);
  const toggle = () => {
    localStorage.setItem(KEY, JSON.stringify(on ? saved.filter((s) => s !== slug) : [...saved, slug]));
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <button type="button" aria-label={label} aria-pressed={on} onClick={toggle} className="-m-2.5 inline-flex size-11 shrink-0 items-center justify-center text-ivory transition-colors hover:text-champagne">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.3">
        <path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />
      </svg>
    </button>
  );
}
