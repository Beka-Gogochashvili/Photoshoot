---
name: FrameSpot
description: Photo and video spaces in Tbilisi. Golden Ratio Editorial: graphite sage, copper, Noto serif and sans.
colors:
  dark:
    bg: "#262826"
    surface: "#2e302d"
    fg: "#ece9e2"
    fg-muted: "#b9bcb3"
    line: "#4a4d48"
    line-strong: "#85877f"
    accent: "#d2a28a"
    cta: "#b68570"
    cta-hover: "#c4937e"
    on-cta: "#201d1a"
    gallery: "#151615"
  light:
    bg: "#f0efeb"
    surface: "#f7f6f3"
    fg: "#262826"
    fg-muted: "#565b53"
    line: "#dddcd5"
    line-strong: "#85877f"
    accent: "#93452f"
    cta: "#93452f"
    cta-hover: "#7a3826"
    on-cta: "#faf7f0"
    gallery: "#f0efeb"
typography:
  headline:
    fontFamily: "Noto Serif, Noto Serif Georgian, Georgia, serif"
    fontSize: "clamp(36px, 4vw + 24px, 42px) phones; clamp(64px, 2.5vw + 28px, 76px) from 1280px"
    fontWeight: 300
    lineHeight: 1.08
  headline-ka:
    fontSize: "headline x 0.86 (phones), x 0.78 (desktop)"
    lineHeight: 1.25
  supporting: { fontFamily: "Noto Sans, Noto Sans Georgian", fontSize: "15px / 17px" }
  nav: { fontFamily: "Noto Serif", fontSize: "14px / 16px" }
  field-label: { fontFamily: "Noto Sans", fontSize: "14px" }
  field-value: { fontFamily: "Noto Sans", fontSize: "16px" }
  cta: { fontFamily: "Noto Sans", fontSize: "16px", fontWeight: 500 }
  card-label: { fontSize: "12px", fontWeight: 500 }
  card-title: { fontFamily: "Noto Serif", fontSize: "22px / 25px" }
  card-body: { fontSize: "14px" }
spacing:
  space-1: "5px"
  space-2: "8px"
  space-3: "13px"
  space-4: "21px"
  space-5: "34px"
  space-6: "55px"
  space-7: "89px"
  space-8: "144px"
rounded:
  hero: "0"
  cta: "2px"
  inputs: "0"
  card-photo: "5px"
  filmstrip: "8-12px"
---

# Design System: FrameSpot

## Overview

**Creative North Star: "Golden Ratio Editorial", home hero "Fullscreen V4"**

The home page opens on one full-screen photograph that changes every 6 seconds. The navbar, headline, search and controls stay still on top of it. Everything below the hero sits on a solid Graphite Sage (dark) or warm stone (light) ground. Copper marks what can be pressed or what is current. Type is Noto Serif for headings and Noto Sans for text, with the Georgian Noto families as matched fallbacks, so both languages share one voice.

Hero layers, back to front: the photographs (crossfading), a functional dark scrim behind the header, copy and controls only, then ivory text, the ivory search panel and the controls. No visible grids, glass, pills or decorative lines.

## Home hero (Fullscreen V4)

- **Frame:** the hero, navbar included, fills the first viewport (`min-height: max(100svh, 640px)`). It grows rather than clipping fields on short screens. Nothing from the next section shows in the first frame.
- **Navbar on home:** `.site-top` is absolute and transparent over the photo. Text is ivory, with no bottom rule and no separators. The top preview bar is hidden on home; its disclosure moves into the hero ("Preview · illustrative photos"). The inset is `--fh-x` (21 / 34 / `max(21px, 3.82vw)`, 55px at 1440).
- **Search (from 64rem):** centred, its centreline at 42% of the hero, width `min(61.8vw, 1050px)` (890px at 1440), 76px tall, 4px radius, no shadow. Order: Space type, Location, Date, then the "Find spaces" button. Labels are 13px and values 17px. Thin dividers sit between fields only. Guests is not in the hero: it is a /spaces filter, and an existing `guests` param is carried through as a hidden input.
- **Search (phones and tablets):** one stacked ivory panel, 59px fields, a full-width 48px button with the arrow on the right. Max 480px wide from 48rem.
- **Headline:** lower-left, its bottom 6vh above the hero edge. EN breaks into two lines at `clamp(64px, 6.4vw, 104px)` (92px at 1440). KA wraps naturally at `clamp(48px, 4.4vw, 76px)` with `max-width: 8.4em`, so it breaks after "შენი". Phones: 42–52px EN, 30–39px KA, placed upper-left under the navbar.
- **Controls:** bottom-right: ‹ 1 / 4 › and pause/play, 44px targets, thin ivory icons. The notice sits below them on desktop and to their left on phones.
- **Text on photos** is ivory in both themes. The search panel is ivory in both themes, with a copper (#b68570) button and ink text. Fixed tokens: `--color-sage-muted` for labels, `--color-sage-line` for dividers and `--color-copper-deep` for focus on the panel.
- **Scrim:** desktop uses gradients behind the header (top), the copy (bottom-left, 20deg) and the controls (bottom-right, 340deg). Stacked layouts use a scrim attached to the copy (`.fh-copy::before`, to 89px below the subtitle) plus a bottom band. All hero text measured at least 4.5:1 (headline at least 3:1) over the 90th-percentile brightest pixels of every photo, at 320–1920px, in both languages.
- **Slideshow (`HeroSlides`):** four photos, an 800ms ease-in-out opacity fade, a new photo every 6000ms. No zoom, parallax or sliding. Prev and next wrap around, and manual navigation restarts the timer. Rotation pauses on the pause button, while focus is in the search or the date panel is open (`HeroHold` context), and while the tab is hidden. Under `prefers-reduced-motion` it starts paused and changes instantly. The first image has `preload`. The next image mounts before it fades in, and shown images stay mounted. The counter is `aria-live="polite"` only while paused.

## Colours

All colours are semantic CSS variables in `src/app/globals.css` (`:root, .scheme-dark` for dark, `[data-theme="light"]` for light), mapped into Tailwind with `@theme inline`. Components never use hex values.

- **bg / surface:** page ground and raised panels (calendar popover).
- **fg / fg-muted:** primary and secondary text. Both pass AA on bg in both themes (dark 12.25:1 and 7.71:1, light 12.91:1 and 6.05:1).
- **line:** decorative hairlines. Dark #4a4d48 is derived (the brief gave no dark decorative border).
- **line-strong (#85877f):** functional borders: search-row separators, inputs. At least 3:1 on bg in both themes (4.08 and 3.16).
- **accent:** copper text accents: card labels and rules, carousel arrows, active states, focus ring.
- **cta / cta-hover / on-cta:** the primary button. Dark: label 5.25:1. Light: 6.26:1.
- **gallery:** fullscreen photo viewer background.
- **.scheme-dark:** photo-backed bands (booking, plan, host) keep dark tokens in either theme, so text over photographs stays legible.
- Error colours (`error-line`, `error-text`) are separate semantic tokens and do not follow the palette.

## Typography

- EN: Noto Serif headings, Noto Sans body. KA: Noto Serif Georgian and Noto Sans Georgian, reached through the same `--font-serif` / `--font-sans` stacks.
- Headings are upright, weight 300-400. No wide letter-spacing.
- Georgian hero headline: see Home hero. Georgian line-height 1.22-1.25.
- Navigation uses the serif to match the approved board.
- Sizes: see the front matter.

## Layout

- **Outer margin `--gr-m`:** 21px phones, 34px tablet, `clamp(34px, 7.08vw - 47px, 89px)` desktop (55 at 1440, 89 at 1920).
- **Navbar `--nav-h`:** 60px phones, 68px tablet, `clamp(68px, 2.71vw + 37px, 89px)` desktop (76 at 1440, 89 at 1920).
- **Cards:** three columns with a 34px gap from 48rem. On phones they form a scroll-snap row, each card 64px narrower than the content so the next one peeks; the gap is 13px.
- Checked with no horizontal overflow at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920.

## Spacing

Fibonacci tokens `--space-1..8` = 5, 8, 13, 21, 34, 55, 89, 144px (also `spacing-f1..f8` in Tailwind). Hero spacing uses only these values.

## Shapes and depth

- Hero, inputs: 0 radius. CTA: 2px. Card photos: 5px. The filmstrip keeps its own 8-12px.
- 1px borders only. No shadows, pills or glass.

## Components

- **Header:** FrameSpot · Explore · Collections · For hosts | Sign in | KA/EN | sun/moon icon. On phones: KA/EN, the icon and the menu, with a labelled theme switch also in the menu. The theme is stored in `localStorage["framespot:theme"]`. On home the header overlays the hero (see above). Elsewhere it is a block.
- **Search field:** a `<label>` with the label text and a control stretched over the whole field, so the full field is clickable. The form submits GET to `/spaces` (`type`, `district`, `date`, `start`, `end`, plus `guests` if present). All are optional; `/spaces` keeps `date`, `start` and `end` in its URLs and listing links, and the listing booking starts from them. Nothing checks availability yet.
- **Month calendar (`MonthCalendar`, shared):** used by the hero date panel, the home booking section and listing booking. Monday first, past dates (Asia/Tbilisi) disabled, the title switches to a month-and-year grid. Selected day: muted copper `--color-champagne-deep` with ink text; today: a 1px copper outline; 4px radius. Arrow keys, Home/End and PageUp/PageDown (Shift for a year) move between days. Booking sections open it in `CalendarPopover` (outside click, Escape, 200ms fade).
- **Hero date panel (`HeroDateTime`):** the Date field is a button, not a native date input. From 64rem the panel hangs from the bar at the same width (calendar 38.2%, times 61.8%), the bar loses its bottom corners and the hero dims. Below 64rem it is a bottom sheet over a backdrop with Clear and Done stuck to its bottom. Whole hours, 24-hour: start 08:00–21:00, end 09:00–22:00; end hours not later than the start are disabled. Picked hours replace the "Date" caption; the value is DD/MM/YYYY. Closes on outside click, Escape and Done, keeping the values; Clear empties them.
- **Editorial cards** (first section below the hero): 3:1 photo, copper label with a 34px rule, serif title link stretched over the whole card, muted one-line body. No section heading.

## Accessibility

- WCAG 2.2 AA contrast, verified on the rendered page in both themes (numbers above). Disabled calendar days are exempt.
- Global focus ring in accent. The card focus ring is drawn on the photo.
- Every control is at least 44px. Pointer cursor on every interactive element.
- `prefers-reduced-motion` removes the crossfade, smooth scroll and filmstrip spring.

## Do's and Don'ts

- **Do** use the semantic variables. Add a token before adding a colour.
- **Do** keep photo-backed bands in `.scheme-dark`.
- **Do** test every type change in Georgian and English.
- **Do** label sample photos and listings as illustrative.
- **Don't** add filters, overlays or tints to photographs.
- **Don't** add shadows, pills, glass or decorative grids.
- **Don't** autoplay the hero carousel.
- **Don't** use synthetic italics for Georgian.
