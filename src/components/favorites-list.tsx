"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useSaved } from "@/components/favorite-button";

/** The listings hearted in this browser, latest first. */
export function FavoritesList({ cards, empty, note, label }: { cards: { slug: string; card: ReactNode }[]; empty: ReactNode; note: string; label: string }) {
  const saved = useSaved();
  const shown = saved?.toReversed().flatMap((slug) => cards.find((c) => c.slug === slug) ?? []);
  // Removing a card takes the focused heart with it: hand focus to the page title instead of losing it.
  const count = shown?.length ?? 0;
  const before = useRef(count);
  useEffect(() => {
    if (count < before.current && document.activeElement === document.body) document.getElementById("account-title")?.focus();
    before.current = count;
  }, [count]);

  if (!shown) return null; // the server can't know; the browser fills it in at once
  if (!count) return empty;
  return (
    <>
      <p className="t-body mt-3 max-w-[60ch] text-fg-muted">{note}</p>
      <ul aria-label={label} className="ds-grid">
        {shown.map(({ slug, card }) => <li key={slug} className="ds-card">{card}</li>)}
      </ul>
    </>
  );
}
