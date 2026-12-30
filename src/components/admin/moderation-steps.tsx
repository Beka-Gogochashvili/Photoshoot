"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { AdminIcon } from "@/components/admin/icon";

/** To the photos before and after the open one, also with the arrow keys. */
export function PhotoSteps({ previous, next, labels }: { previous?: string; next?: string; labels: { previous: string; next: string } }) {
  const steps = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as Element).closest?.("input, textarea, select") || document.querySelector("dialog[open]")) return;
      steps.current?.querySelector<HTMLAnchorElement>(`[aria-keyshortcuts="${e.key}"]`)?.click();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  return (
    <div ref={steps} className="grid flex-none grid-cols-2">
      {previous && <Link href={previous} scroll={false} aria-label={labels.previous} title={labels.previous} aria-keyshortcuts="ArrowLeft" className="adm-icon"><AdminIcon name="left" /></Link>}
      {next && <Link href={next} scroll={false} aria-label={labels.next} title={labels.next} aria-keyshortcuts="ArrowRight" className="adm-icon col-start-2"><AdminIcon name="right" /></Link>}
    </div>
  );
}
