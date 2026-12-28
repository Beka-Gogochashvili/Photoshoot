"use client";

import { useSyncExternalStore } from "react";
import { glassLight } from "./glass";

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

/** Slugs of the saved spaces, oldest first; null while the server renders. */
export function useSaved(): string[] | null {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return raw && JSON.parse(raw);
}

/** `photo`: the glass heart that sits on a listing photograph (discovery grid). */
export function FavoriteButton({ slug, label, variant }: { slug: string; label: string; variant?: "photo" }) {
  const saved = useSaved() ?? [];
  const on = saved.includes(slug);
  const toggle = () => {
    localStorage.setItem(KEY, JSON.stringify(on ? saved.filter((s) => s !== slug) : [...saved, slug]));
    window.dispatchEvent(new Event(EVENT));
  };
  const heart = (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={variant ? "ds-fav-icon" : "size-6"} fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth={variant ? 1.6 : 1.3}>
      <path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />
    </svg>
  );
  if (variant === "photo")
    return (
      <button type="button" aria-label={label} aria-pressed={on} onClick={toggle} {...glassLight} className="glass ds-fav">
        {heart}
      </button>
    );
  return (
    <button type="button" aria-label={label} aria-pressed={on} onClick={toggle} className="-m-2.5 inline-flex size-11 shrink-0 items-center justify-center text-fg transition-colors hover:text-accent">
      {heart}
    </button>
  );
}
