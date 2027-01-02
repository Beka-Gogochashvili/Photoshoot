"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { createMap, Pin } from "./leaflet-map";

type Labels = { map: string; loading: string; failed: string; zoomIn: string; zoomOut: string; fit: string; marker: string; group: string; close: string };
const slugOf = (t: EventTarget | null) => (t as Element | null)?.closest?.("[data-slug]")?.getAttribute("data-slug") ?? undefined;
const cardOf = (slug?: string) => (slug ? document.querySelector<HTMLElement>(`.sp-cards [data-slug="${CSS.escape(slug)}"]`) : null);

const Control = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">{children}</svg></button>
);

/** The map beside the list. Leaflet and the tiles are fetched once the map is on screen, never while it is hidden. */
export function SpacesMap({ pins, missing, labels }: { pins: Pin[]; missing?: string; labels: Labels }) {
  const pane = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const map = useRef<ReturnType<typeof createMap>>(undefined);
  const pinsNow = useRef(pins);
  const [state, setState] = useState<"waiting" | "ready" | "failed">("waiting");
  const [picked, setPicked] = useState<string>();
  const chosen = pins.find((p) => p.slug === picked);

  useEffect(() => {
    let off = false;
    const start = async () => {
      try {
        const { createMap } = await import("./leaflet-map");
        if (off) return;
        let loaded = false;
        map.current = createMap(canvas.current!, {
          pick: (slug) => {
            setPicked(slug);
            const card = cardOf(slug);
            if (card?.checkVisibility()) card.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
          },
          ok: () => { loaded = true; setState("ready"); },
          fail: () => { if (!loaded) setState("failed"); },
        }, {
          marker: (name) => labels.marker.replace("{name}", name),
          group: (count) => labels.group.replace("{count}", String(count)),
        });
        map.current.setPins(pinsNow.current);
      } catch (e) {
        console.error(e);
        if (!off) setState("failed");
      }
    };
    // A hidden pane never meets the screen, so this also waits for "Show map".
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      if ("requestIdleCallback" in window) requestIdleCallback(() => !off && start(), { timeout: 1500 });
      else setTimeout(() => !off && start(), 300);
    });
    seen.observe(pane.current!);
    return () => { off = true; seen.disconnect(); map.current?.destroy(); map.current = undefined; };
  }, [labels.marker, labels.group]);

  useEffect(() => {
    pinsNow.current = pins;
    map.current?.setPins(pins);
  }, [pins]);

  // The card under the pointer or with the focus lights its marker; otherwise the one in the preview.
  useEffect(() => {
    map.current?.setActive(picked);
    const card = cardOf(picked);
    card?.setAttribute("data-active", "");
    const over = (e: Event) => map.current?.setActive(slugOf(e.target) ?? picked);
    const out = () => map.current?.setActive(picked);
    const list = document.querySelector(".sp-cards");
    list?.addEventListener("pointerover", over);
    list?.addEventListener("focusin", over);
    list?.addEventListener("pointerleave", out);
    list?.addEventListener("focusout", out);
    return () => {
      card?.removeAttribute("data-active");
      list?.removeEventListener("pointerover", over);
      list?.removeEventListener("focusin", over);
      list?.removeEventListener("pointerleave", out);
      list?.removeEventListener("focusout", out);
    };
  }, [picked, pins]);

  useEffect(() => { if (picked) preview.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true }); }, [picked]);

  const close = () => { if (picked) map.current?.focus(picked); setPicked(undefined); };
  return (
    <section ref={pane} aria-label={labels.map} className="sp-map">
      <div ref={canvas} className="sp-map-canvas" />
      {/* No results: no tiles are asked for, and the list says it. */}
      {state !== "ready" && pins.length > 0 && <p role="status" className="sp-map-status">{state === "failed" ? labels.failed : labels.loading}</p>}
      <div className="sp-map-controls">
        <Control label={labels.zoomIn} onClick={() => map.current?.zoom(1)}><path d="M12 5.5v13M5.5 12h13" /></Control>
        <Control label={labels.zoomOut} onClick={() => map.current?.zoom(-1)}><path d="M5.5 12h13" /></Control>
        <Control label={labels.fit} onClick={() => map.current?.fit()}><circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="2" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /></Control>
      </div>
      {missing && <p className="sp-map-missing">{missing}</p>}
      {chosen && (
        <div ref={preview} role="group" aria-label={chosen.title} onKeyDown={(e) => { if (e.key === "Escape") close(); }} className="sp-preview">
          <Link href={chosen.href} className="sp-preview-link">
            <Image src={chosen.photo} alt="" width={120} height={90} sizes="120px" />
            <span><b>{chosen.title}</b><small>{chosen.place}</small>{chosen.price && <small className="sp-preview-price">{chosen.price}</small>}</span>
          </Link>
          <button type="button" aria-label={labels.close} onClick={close}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="m7 7 10 10M17 7 7 17" /></svg></button>
        </div>
      )}
    </section>
  );
}
