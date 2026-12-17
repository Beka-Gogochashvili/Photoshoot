---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/spaces/page.tsx"]
---

# Home page brief: UI rebuild v2 (approved 2026-12-17)

**Mode:** Persuade (Experience-leaning). **Audience:** local photographers, creators, couples; phone-first; Georgian and English.
**Job:** see the spaces as an exhibition, then find and open one.
**Proof:** real space photos lead; every location shows name, district and price per hour. No invented reviews or stats. "Sample listings" notice stays.

**Scope:** home page only (`/`), plus `/spaces` sharing the new grid and filters. Location page is phase 2 (old look until then). Backend, data, booking logic, routes, localization and the FrameSpot name are kept. No layout, component or style from Gallery (A) or the Contact Sheet attempt.

**Sections:** top bar (FrameSpot, "Find a space" to #search, working ka/EN switch by cookie; no dead links) · scroll-driven horizontal gallery of all sample spaces (8) · visible "All locations ↓" · search (date with an availability-not-checked note in both languages, district, people) and style filters · three-column grid (photo, name, district, short line, price) · minimal footer with only working links.

**States:** filters via URL params; empty filter result says so with a reset link; long Georgian names wrap; headings stay readable on phones in both languages (heavier weight if light is too thin); reduced motion gives a plain sideways strip; phones swipe natively.

## Direction contract

**THESIS:** FrameSpot's home is a photo exhibition walked sideways: vertical scroll carries the visitor past the spaces as tall prints that grow as they arrive at the left wall. It refuses the marketplace default of a hero image with an overlapping search bar and rows of equal cards.

**OWN-WORLD:** Warm gallery-wall off-white ground, warm near-black ink, one saperavi-wine accent used only for actions and the active state. Noto Serif Georgian for headings (light to regular weight, narrow width), Noto Sans Georgian for text. No cards, shadows, gradients or ornament; prints sit directly on the wall with captions set like exhibition labels beneath them.

**STORY:** The visitor sees real spaces at exhibition scale, believes FrameSpot curates distinctive Tbilisi locations at local prices, narrows by date, district, people or style, and opens a location.

**FIRST VIEWPORT:** Desktop: slim top bar; the gallery fills the viewport, tall prints bottom-aligned on one baseline, largest at the left (about 64vh) shrinking to the right, about four visible; each print captioned with name, district and price per hour; the h1 small at top left; "All locations ↓" visible at bottom right. Phone: top bar, h1, a natively swipeable strip of equal tall prints with captions, "All locations ↓" visible.

**FORM:** seed: none (pinned) — "Horizontal gallery of 8–12 featured locations in tall photos, like motion-*.jpg in order… Photos are larger on the left, smaller on the right, and resize smoothly as they move." / "An elegant photo exhibition: warm off-white, never dark." / "All locations in a three-column grid like grid.jpg".

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
