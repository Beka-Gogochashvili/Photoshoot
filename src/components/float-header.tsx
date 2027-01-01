"use client";

import { useEffect, useRef } from "react";

/** Turns the home header into the floating capsule (nav.css) once the page has scrolled past this mark, 90px down (.ph-mark). */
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
