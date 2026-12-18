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

**Creative North Star: "Golden Ratio Editorial"**

The home page is one golden rectangle: copy and search on the left 38.2%, a photograph on the right 61.8%, joined by a soft fade. Everything sits on a solid Graphite Sage (dark) or warm stone (light) ground. Copper marks what can be pressed or what is current. Type is Noto Serif for headings and Noto Sans for text, with the Georgian Noto families as matched fallbacks, so both languages share one voice.

Layers, back to front: the solid background, the photograph with its mask fade, then the copy and form on the opaque background. No visible grids, glass, shadows or pills.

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
- Georgian headline is scaled down (0.86 on phones, 0.78 on desktop) with line-height 1.25, so "იპოვე შენი / შემდეგი კადრი." keeps the English line count.
- Navigation uses the serif to match the approved board.
- Sizes: see the front matter.

## Layout

- **Grid (from 64rem):** `grid-template-columns: 1fr 1.618fr`, areas `"copy photo" "nav nav"`. At 1440 the left zone is 550px. At 1920 it is 733px.
- **Outer margin `--gr-m`:** 21px phones, 34px tablet, `clamp(34px, 7.08vw - 47px, 89px)` desktop (55 at 1440, 89 at 1920).
- **Navbar `--nav-h`:** 60px phones, 68px tablet, `clamp(68px, 2.71vw + 37px, 89px)` desktop (76 at 1440, 89 at 1920).
- **Search form:** full width on phones, then `clamp(340px, 16.67vw + 100px, 420px)`. Rows are 48px high on phones and 55px from 64rem. The label column is 38.2% of the row.
- **Photo:** phones 1.618:1 full-bleed (390x241), bottom mask fade. Tablet 2:1. Desktop at least 38.2vw tall, pulled left by half its fade width (`--fade: clamp(89px, 10vw, 233px)`) with a left-to-right mask.
- **Carousel nav:** centred "← 1/3 →" under the hero, with 1px line-strong rules running out to both margins.
- **Cards:** three columns with a 34px gap from 48rem. On phones they form a scroll-snap row, each card 64px narrower than the content so the next one peeks; the gap is 13px.
- **Phone order:** navbar, photo, fade, headline, subtitle, form, button, carousel nav, cards.
- Checked with no horizontal overflow at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920.

## Spacing

Fibonacci tokens `--space-1..8` = 5, 8, 13, 21, 34, 55, 89, 144px (also `spacing-f1..f8` in Tailwind). Hero spacing uses only these values.

## Shapes and depth

- Hero, inputs: 0 radius. CTA: 2px. Card photos: 5px. The filmstrip keeps its own 8-12px.
- 1px borders only. No shadows, pills or glass.

## Components

- **Header:** FrameSpot · Explore · Collections · For hosts | Sign in | KA/EN. There is no sun icon. The theme switch is a labelled button in the footer and in the phone menu (`ThemeToggle withLabel`), stored in `localStorage["framespot:theme"]`. The header is a block above the hero and never overlaps it.
- **Search row:** a `<label>` with the label text and a control stretched over the whole row, so the full row is clickable. Fields: district, date, type, guests. The form submits GET to `/spaces` with the same query parameters as before.
- **Primary button:** full form width. Text on the left, arrow on the right. 16px, weight 500.
- **Hero carousel (`HeroSlides`):** three photos with a 450ms opacity crossfade (none under reduced motion). Manual only: buttons, arrow keys on the focused photo region, or a swipe over 40px. The counter is `aria-live`. The search form is a child, so its values survive slide changes. Only the first photo has `priority`.
- **Editorial cards:** 3:1 photo, copper label with a 34px rule, serif title link stretched over the whole card, muted one-line body. No section heading.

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
