"use client";

import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";

/** Large screens: the map stands beside the list unless hidden, which this browser remembers. */
const KEY = "framespot:map";
const EVENT = "framespot:map";
/** Before first paint, so a hidden map never flashes. */
export const mapScript = `try{if(localStorage.getItem("${KEY}")==="off")document.documentElement.dataset.spMap="off"}catch(e){}`;

const root = () => document.documentElement;
const subscribe = (fn: () => void) => {
  addEventListener(EVENT, fn);
  return () => removeEventListener(EVENT, fn);
};
const set = (name: "spMap" | "spView", value?: string) => {
  if (value) root().dataset[name] = value;
  else delete root().dataset[name];
  dispatchEvent(new Event(EVENT));
};

const MapIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20ZM9 4v13.5M15 6.5V20" /></svg>
);

/** In the sticky row, on large screens. */
export function MapToggle({ show, hide }: { show: string; hide: string }) {
  const off = useSyncExternalStore(subscribe, () => root().dataset.spMap === "off", () => false);
  // Arriving by a link inside the app runs no inline script.
  useLayoutEffect(() => {
    try { if (localStorage.getItem(KEY) === "off" && !root().dataset.spMap) set("spMap", "off"); } catch {}
  }, []);
  const toggle = () => {
    set("spMap", off ? undefined : "off");
    try { if (off) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "off"); } catch {}
  };
  return <button type="button" onClick={toggle} className="sp-map-toggle"><MapIcon /><span>{off ? show : hide}</span></button>;
}

let listTop = 0;

/** The floating button on phones: list or map, in the same place of the same address. */
export function MapSwitch({ map, list }: { map: string; list: string }) {
  const onMap = useSyncExternalStore(subscribe, () => root().dataset.spView === "map", () => false);
  useEffect(() => () => set("spView"), []); // leaving the page
  const toggle = () => {
    if (!onMap) listTop = scrollY;
    set("spView", onMap ? undefined : "map");
    scrollTo({ top: onMap ? listTop : 0, behavior: "instant" });
  };
  return (
    <button type="button" onClick={toggle} className="sp-switch">
      {onMap ? <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M8.5 6h12M8.5 12h12M8.5 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg> : <MapIcon />}
      {onMap ? list : map}
    </button>
  );
}
