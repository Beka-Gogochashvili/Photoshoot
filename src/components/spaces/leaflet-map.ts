import L from "leaflet";
import "leaflet/dist/leaflet.css";

/** Loaded only when the map is on screen (spaces-map.tsx). */
export type Pin = { slug: string; title: string; place: string; href: string; photo: string; price?: string; lat: number; lng: number };

/** OpenStreetMap's own server suits light use only (operations.osmfoundation.org/policies/tiles): set another provider for real traffic. */
const TILES = process.env.NEXT_PUBLIC_MAP_TILES_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
const MAX_ZOOM = Number(process.env.NEXT_PUBLIC_MAP_MAX_ZOOM) || 19;
/** Results are never shown closer than a few streets around them. */
const FIT_ZOOM = 14;
const PILL_HEIGHT = 32;
const PILL_WIDTH = 210; // the same in spaces-map.css

export function createMap(el: HTMLElement, on: { pick: (slug: string) => void; fail: () => void; ok: () => void }, text: { marker: (name: string) => string; group: (count: number) => string }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const map = L.map(el, { zoomControl: false, scrollWheelZoom: false, worldCopyJump: true, minZoom: 1, maxZoom: MAX_ZOOM, zoomSnap: 0.5, zoomAnimation: !still, fadeAnimation: !still, markerZoomAnimation: !still });
  map.attributionControl.setPrefix(false);
  const layer = L.layerGroup().addTo(map);
  let pins: Pin[] = [];
  let active: string | undefined;
  let tiles: L.TileLayer | undefined;
  /** What stands on the map now: one pin, or several that would cover each other. */
  let shown: { slugs: string[]; el: HTMLElement }[] = [];

  // The plain wheel belongs to the page. With Ctrl or ⌘ (also a trackpad pinch) it zooms.
  const wheel = (e: WheelEvent) => (e.ctrlKey || e.metaKey ? map.scrollWheelZoom.enable() : map.scrollWheelZoom.disable());
  el.addEventListener("wheel", wheel, { capture: true, passive: true });

  const paint = () => shown.forEach((m) => m.el.toggleAttribute("data-active", !!active && m.slugs.includes(active)));
  const pillWidth = (s: string) => Math.min(PILL_WIDTH, 24 + s.length * 7.5);
  const width = (p: Pin) => pillWidth(p.price ?? p.title);
  const fitTo = (some: Pin[], close = FIT_ZOOM) => {
    if (some.length) map.fitBounds(L.latLngBounds(some.map((p) => [p.lat, p.lng])), { padding: [Math.min(PILL_WIDTH / 2 + 10, el.clientWidth * 0.22), 50], maxZoom: close, animate: !still && !!tiles });
  };

  const draw = () => {
    layer.clearLayers();
    shown = [];
    const last = map.getZoom() >= map.getMaxZoom();
    // Pills that would cover each other become one, in their middle, until none do; the closest two first, so far groups stay apart.
    // shortcut: compares every pair each time, fine for a hundred listings; use leaflet.markercluster beyond that.
    const groups = pins.map((p) => ({ ...map.project([p.lat, p.lng]), w: width(p), pins: [p] }));
    while (!last) {
      let pair: [number, number] | undefined;
      let least = Infinity;
      groups.forEach((g, i) => groups.slice(0, i).forEach((o, j) => {
        const [dx, dy] = [Math.abs(g.x - o.x), Math.abs(g.y - o.y)];
        if (dx < (g.w + o.w) / 2 && dy < PILL_HEIGHT && dx + dy < least) [least, pair] = [dx + dy, [j, i]];
      }));
      if (!pair) break;
      const all = [...groups[pair[0]].pins, ...groups.splice(pair[1], 1)[0].pins];
      const { x, y } = map.project(L.latLngBounds(all.map((p) => [p.lat, p.lng])).getCenter());
      groups[pair[0]] = { x, y, w: pillWidth(text.group(all.length)), pins: all };
    }
    for (const g of groups) {
      const [first] = g.pins;
      const many = g.pins.length > 1;
      const at = L.latLngBounds(g.pins.map((p) => [p.lat, p.lng])).getCenter();
      const pill = document.createElement("span");
      pill.textContent = many ? text.group(g.pins.length) : (first.price ?? first.title); // text, never HTML
      pill.className = "sp-pin";
      pill.toggleAttribute("data-many", many);
      const marker = L.marker(many ? at : [first.lat, first.lng], { icon: L.divIcon({ html: pill, className: "sp-marker", iconSize: undefined }), riseOnHover: true }).addTo(layer);
      const open = () => (many ? fitTo(g.pins, MAX_ZOOM) : on.pick(first.slug));
      const node = marker.getElement()!;
      node.setAttribute("aria-label", many ? `${text.group(g.pins.length)}: ${g.pins.map((p) => p.title).join(", ")}` : text.marker([first.title, first.price].filter(Boolean).join(", ")));
      marker.on("click", open);
      node.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
      shown.push({ slugs: g.pins.map((p) => p.slug), el: node });
    }
    paint();
  };
  map.whenReady(() => map.on("zoomend", draw)); // the first view comes before the marker layer is on the map

  const resize = new ResizeObserver(() => { if (el.clientWidth) map.invalidateSize({ animate: false }); });
  resize.observe(el);

  return {
    setPins(next: Pin[]) {
      pins = next;
      if (!pins.length) return draw();
      fitTo(pins);
      draw();
      // Only now: the first view is known, so no other tiles are asked for.
      tiles ??= L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: MAX_ZOOM }).once("tileload", on.ok).on("tileerror", on.fail).addTo(map);
    },
    setActive(slug?: string) { active = slug; paint(); },
    focus(slug: string) { shown.find((m) => m.slugs.includes(slug))?.el.focus(); },
    zoom(by: 1 | -1) { map.setZoom(map.getZoom() + by); },
    fit() { fitTo(pins); },
    destroy() { resize.disconnect(); el.removeEventListener("wheel", wheel, { capture: true }); map.remove(); },
  };
}
