---
name: FrameSpot
description: Photo and video spaces in Tbilisi, shown as a sideways photo exhibition.
colors:
  wall: "#f2eee7"
  field: "#fbf9f5"
  ink: "#1d1b18"
  muted: "#5f5952"
  rule: "#d8d0c4"
  wine: "#5c1f2b"
  wine-deep: "#451720"
typography:
  display:
    fontFamily: "Noto Serif Georgian, Georgia, serif"
    fontSize: "clamp(2rem, 2.9vw, 3.25rem)"
    fontWeight: 340
    lineHeight: 1.08
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 82"
  headline:
    fontFamily: "Noto Serif Georgian, Georgia, serif"
    fontSize: "3rem"
    fontWeight: 340
    lineHeight: 1.08
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 82"
  title:
    fontFamily: "Noto Serif Georgian, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 340
    lineHeight: 1.25
    fontVariation: "'wdth' 82"
  caption-title:
    fontFamily: "Noto Serif Georgian, Georgia, serif"
    fontSize: "1.125rem"
    fontWeight: 340
    lineHeight: 1.375
    fontVariation: "'wdth' 82"
  body:
    fontFamily: "Noto Sans Georgian, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "Noto Sans Georgian, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Noto Sans Georgian, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.14em"
spacing:
  pad: "clamp(1.25rem, 4vw, 4rem)"
  strip-gap: "1rem"
  grid-gap-x: "2.5rem"
  grid-gap-x-lg: "3rem"
  grid-gap-y: "4rem"
  grid-gap-y-lg: "5rem"
  section-top: "5rem"
  section-top-md: "7rem"
components:
  button-primary:
    backgroundColor: "{colors.wine}"
    textColor: "{colors.field}"
    typography: "{typography.body}"
    rounded: "0"
    padding: "0 32px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.wine-deep}"
    textColor: "{colors.field}"
  field-input:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "0"
    padding: "8px 0"
    height: "44px"
  text-link:
    textColor: "{colors.muted}"
    height: "44px"
  text-link-active:
    textColor: "{colors.wine}"
  gallery-caption:
    textColor: "{colors.ink}"
    typography: "{typography.caption-title}"
  location-entry-title:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
  location-entry-title-hover:
    textColor: "{colors.wine}"
---

# Design System: FrameSpot

## Overview

**Creative North Star: "The Sideways Exhibition"**

FrameSpot presents its spaces the way a gallery hangs prints: tall photographs placed directly on a warm wall, each with a small label beneath it. On large screens the home page is walked sideways; vertical scroll carries the visitor past the prints, which grow as they reach the left wall and share one bottom baseline. Everything else (search, filters, the full grid of locations) stays quiet so the photographs carry the page.

The world is light, warm and flat. There is one colour of intent, a saperavi wine, and it appears only where the visitor can act or has chosen something. Type is a narrow, light Noto Serif Georgian for headings and Noto Sans Georgian for text, both chosen because they set Georgian and Latin with equal care. The page refuses the marketplace default of a hero image with an overlapping search bar and rows of equal cards.

**Key Characteristics:**
- Warm off-white gallery wall, never a dark theme.
- Photographs sit directly on the wall: no frames, cards, shadows or gradients.
- Captions are exhibition labels: name in the serif, district and price per hour in muted sans.
- One accent, wine, reserved for actions and the active state.
- Bilingual by construction: every type rule is tested in Georgian and English.

## Colors

A warm, low-contrast neutral ground with near-black ink and a single deep wine accent.

### Primary
- **Saperavi Wine** (#5c1f2b): the primary button fill, the active filter and active language, hover on titles and links, the focus ring, text selection and native control accents. Nothing decorative.
- **Deep Saperavi** (#451720): hover state of the primary button only.

### Neutral
- **Gallery Wall** (#f2eee7): the page ground everywhere (set on `html`).
- **Field** (#fbf9f5): text on wine (button label, selection). Not used as a panel colour.
- **Warm Ink** (#1d1b18): headings, body text, input underlines, the "All locations" link underline.
- **Label Grey** (#5f5952): secondary text: subtitles, districts, prices in captions, field labels, inactive filters, counts, the notice bar.
- **Hanging Rule** (#d8d0c4): hairline dividers (notice bar, filter row, price rule, footer), the language-switch divider, and the placeholder behind photos while they load.

### Named Rules
**The One Wine Rule.** Wine marks only what the visitor can press or has selected. If a wine element cannot be clicked and is not the current choice, it is wrong.

**The Lit Wall Rule.** The ground is always Gallery Wall. No dark sections, no dark mode, no tinted bands.

## Typography

**Display Font:** Noto Serif Georgian (fallback Georgia, serif), loaded with the width axis and set at 82% width. Narrow and light, it reads like an exhibition title.
**Body Font:** Noto Sans Georgian (fallback system-ui, sans-serif). Plain and legible in both scripts.

Every serif heading uses the `display` utility: 82% width, line-height 1.08, tracking -0.005em, weight 420 below 64rem and 340 from 64rem up.

### Hierarchy
- **Display** (340, clamp(2rem, 2.9vw, 3.25rem) on the pinned desktop gallery; 32px on phones, 3rem from 48rem): the home h1, small at top left of the gallery, max 30ch.
- **Headline** (340, 2.25rem on phones, 3rem from 48rem): section headings ("Find a space", "All locations").
- **Title** (340, 26px on phones, 1.875rem from 48rem, leading-tight): location names in the grid.
- **Caption title** (340, 1.125rem, line-height 1.375, max two lines): print names in the gallery.
- **Body** (400, 1rem, 1.5): summaries, subtitles (max 40 to 48ch). Navigation and text links run at 15px.
- **Small** (400, 0.875rem): district and price under prints, the availability note, footer rights.
- **Label** (`caps` utility, 0.75rem, line-height 1rem): field labels and districts in the grid. Uppercase with 0.14em tracking only for `:lang(en)`.

### Named Rules
**The No Mtavruli Rule.** Uppercasing applies only to English. The `caps` utility transforms text under `:lang(en)` and leaves Georgian in its normal case, because all-caps Georgian (Mtavruli) reads poorly.

**The Two Weights Rule.** Headings are 340 on large screens and 420 on phones. A light serif that looks elegant at 50px goes thin and broken in Georgian at 32px.

## Layout

- **Edge padding:** one fluid inset, `--pad` (clamp(1.25rem, 4vw, 4rem)), via the `px-pad` utility on every section. No max-width container on the new surfaces; content runs to the padded edge.
- **Breakpoints:** 40rem (header spacing), 48rem (two-column grid, larger headings, four-column search form), 64rem (three-column grid, light heading weight, pinned gallery).
- **Gallery, pinned** (from 64rem with motion allowed): the stage pins 7rem below the top (notice bar plus header). The largest print is at most 64vh tall. Prints are 2:3 and bottom-aligned on one baseline, with caption and foot bands below. Each print loses 16% of height per place to the right, down to 42%, with a gap of 0.052 print heights. The page spends 60vh of scroll per print.
- **Gallery, strip** (phones, tablets, reduced motion): a native horizontal scroll with snap, 1rem gaps, equal prints 2/3 of min(42svh, 100vw) wide, scrollbar hidden on touch.
- **Search:** one row from 48rem, columns 1.3fr / 1fr / 0.6fr / auto, gaps 2.5rem by 1.75rem. Style filters sit below a hairline, gaps 1.75rem by 0.25rem.
- **Grid:** one column, two from 48rem, three from 64rem. Gaps 2.5rem by 4rem, widening to 3rem by 5rem from 64rem. Photos 3:2.
- **Section rhythm:** search starts 5rem down (7rem from 48rem), the grid 4rem (5rem). Footer has a 4rem top margin and 3rem vertical padding.

## Elevation & Depth

Fully flat. No `box-shadow` anywhere on the system surfaces, and no tonal layering. Depth comes only from photographs against the wall and from hairline rules. **Shadow Vocabulary:** none.

### Named Rules
**The Prints On The Wall Rule.** A photograph never sits in a card, frame, shadow or gradient overlay. It hangs on the wall with its label below.

## Shapes

Square corners throughout (0 radius): photos, button, inputs. Borders are 1px hairlines in Hanging Rule for structure, or 1px Warm Ink underlines for inputs and the "All locations" link. Photos are clipped to fixed ratios: 2:3 for gallery prints, 3:2 in the grid.

## Components

**Primary button.** The only filled control. Wine fill with Field text, 48px tall, 32px horizontal padding, square corners, 1rem text. Hover: Deep Saperavi. Focus: the global wine ring.

**Inputs (date, district, number).** Underlined fields: transparent background, 1px Warm Ink bottom border, 44px tall, 8px vertical padding, 1rem text. A `caps` label sits above in Label Grey. On focus the underline turns wine and the global ring shows. The date field has a short note below it, linked with `aria-describedby`: the availability check does not exist yet.

**Text links and filters.** 44px tall, 15px text, no fill. Inactive filters and languages are Label Grey and turn Warm Ink on hover. The active filter or language is wine and underlined with a 6px offset, marked with `aria-current` or `aria-pressed`. Standalone links (footer, empty-state reset) are underlined and turn wine on hover.

**Header.** 64px tall (80px from 48rem): FrameSpot wordmark in the display serif (22px, 26px, then 30px) on the left. On the right: "Find a space" and a two-button language form (ქართ / EN) split by a 1px by 16px rule. The language is stored in a cookie through a server action. Above the header, a notice bar (min 32px, 12px muted text, hairline below) says the listings are samples.

**Signature: Exhibition gallery.** Tall prints captioned as exhibition labels: the name in caption-title serif (turns wine on hover), then district · price per hour in small muted sans. On large screens with motion allowed, scroll drives the sideways walk. Tabbing to a print scrolls the page until that print reaches the left wall. An "All locations ↓" link (15px, Warm Ink underline, inline SVG arrow) sits at the bottom right of the stage.

**Location entry (grid).** Not a card: a 3:2 photo on a Hanging Rule placeholder, then title (serif, wine on hover), district in `caps`, summary up to 48ch in Label Grey, and the price per hour pinned to the bottom above a hairline, in tabular figures. On hover the photo scales to 1.02 over 700ms ease-out. Reduced motion turns this off.

**Empty state.** A hairline, one line of body-large text saying nothing matched, and an underlined "show all" reset link.

**Footer.** Hairline top: wordmark (display, 1.5rem) with a muted tagline; one link to all locations; rights line in small muted text.

## Do's and Don'ts

### Do:
- **Do** keep the page ground Gallery Wall (#f2eee7) on every surface.
- **Do** reserve wine (#5c1f2b) for the primary button, the active filter or language, hover on interactive text, and the focus ring.
- **Do** give every interactive target at least 44px of height (`min-h-11`). The primary button is 48px.
- **Do** keep the global focus ring: 2px solid wine, offset 3px.
- **Do** set every serif heading with the `display` utility, so phones get weight 420 and large screens 340.
- **Do** use `caps` for small labels and rely on it to uppercase English only.
- **Do** caption every photograph with name, district and price per hour, like an exhibition label.
- **Do** give scroll-driven or hover motion a reduced-motion fallback: the plain strip, no scale, no smooth scroll.

### Don't:
- **Don't** add a dark theme or dark section.
- **Don't** put photos or listings in cards, behind shadows, or under gradient overlays.
- **Don't** round corners.
- **Don't** use wine for decoration, headings at rest, or non-interactive emphasis.
- **Don't** uppercase Georgian text with `uppercase` or `text-transform` outside `caps`.
- **Don't** add a hero image with an overlapping search bar.
- **Don't** add dead links. Header and footer carry only links that work.
- **Don't** build new surfaces on the legacy aliases (`paper`, `surface`, `bone`, `line`, `ink-soft`, `graphite`, `terracotta`, `terracotta-dark`, `font-display`, the `label` and `container-page` utilities). They exist only so the phase-1 location page and booking panel render until phase 2, then they are removed.
