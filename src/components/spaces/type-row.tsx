"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { dragScroll } from "@/components/drag-scroll";

/** The space types over the list: one row that a mouse can drag where it doesn't fit. */
export function TypeRow({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLElement>(null);
  useEffect(() => dragScroll(row.current!), []);
  return <nav ref={row} aria-label={label} className="sp-types">{children}</nav>;
}
