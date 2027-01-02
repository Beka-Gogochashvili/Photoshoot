"use client";

import { useEffect, useRef } from "react";

/** Turns the home header into the sticky bar with the search (nav.css) once the hero has gone under it: the mark (.ph-mark) is as tall as the hero, less the bar. */
export function FloatHeader() {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-top")!;
    const observer = new IntersectionObserver(([entry]) => header.toggleAttribute("data-float", !entry.isIntersecting));
    observer.observe(mark.current!);
    return () => { observer.disconnect(); header.removeAttribute("data-float"); };
  }, []);
  return <span ref={mark} aria-hidden="true" className="ph-mark" />;
}
