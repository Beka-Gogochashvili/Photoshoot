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
  supporting: { fontFamily: "Noto Sans, Noto Sans Georgian", fontSize: "15px / 17px" }
  nav: { fontFamily: "Noto Serif", fontSize: "14px / 16px" }
  field-label: { fontFamily: "Noto Sans", fontSize: "14px" }
  field-value: { fontFamily: "Noto Sans", fontSize: "16px" }
  cta: { fontFamily: "Noto Sans", fontSize: "16px", fontWeight: 500 }
  section: { fontFamily: "Noto Serif", fontSize: "clamp(28px, 1.2rem + 1.65vw, 44px)", fontWeight: 300, lineHeight: 1.15, letterSpacing: "-0.01em" }
  section-ka: { fontSize: "clamp(25px, 1.05rem + 1.6vw, 40px)", lineHeight: 1.3, letterSpacing: "0" }
  item: { fontFamily: "Noto Serif", fontSize: "clamp(17px, 0.85rem + 0.6vw, 22px)", fontWeight: 400, lineHeight: 1.3 }
  item-ka: { fontSize: "clamp(16px, 0.85rem + 0.4vw, 19px)", lineHeight: 1.45 }
  body: { fontFamily: "Noto Sans", fontSize: "clamp(15px, 0.9rem + 0.15vw, 17px)", lineHeight: 1.55 }
  card-body: { fontSize: "15px" }
  listing: { fontFamily: "Newsreader, Noto Serif Georgian", fontWeight: "300 titles / 400 card names" }
  listing-italic: { fontFamily: "Newsreader Italic, Newsreader", fontWeight: "300 / 400" }
  text-ka: { fontFamily: "Noto Sans Georgian", fontWeight: "300-600" }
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
  control: "4px"
  photo: "8px"
  icon-button: "50%"
  filmstrip: "8px / 12px"
---

# Design System: FrameSpot

## Overview

**Creative North Star: "Golden Ratio Editorial", home hero "Functional minimalism"**

The home page opens on one full-screen photograph that changes every 6 seconds. The navbar, search and controls stay still on top of it. Everything below the hero sits on a solid Graphite Sage (dark) or warm stone (light) ground. Copper marks what can be pressed or what is current. Type is Noto Serif for headings and Noto Sans for text, with the Georgian Noto families as matched fallbacks, so both languages share one voice.

Hero layers, back to front: the photographs (crossfading), a functional dark scrim behind the header and controls only, the blend into the page ground at the foot, then the notice (ivory; dark in the light theme, on the blend), the ivory search panel and the controls. No visible grids, glass, pills or decorative lines.

## Home hero

- **Frame:** the hero, navbar included, fills the first viewport (`min-height: max(100svh, 640px)`). It grows rather than clipping fields on short screens. Nothing from the next section shows in the first frame.
- **Navbar on home:** `.site-top` is absolute and transparent over the photo. Text is ivory, with no bottom rule and no separators. The top preview bar is hidden on home; its disclosure moves into the hero ("Preview · illustrative photos"). The inset is the page margin `--gr-m`.
- **Search (from 64rem):** centred, its centreline at 48% of the hero (a little higher under 830px of height, so the open date panel fits; 28.5% on upright large tablets, above the model's face), width `clamp(860px, 61.8vw, 1050px)` (890px at 1440; the floor keeps the longest Georgian value whole at 1024), 76px tall, 4px radius, no shadow. Order: Space type, Location, Date, then the "Find spaces" button. Labels are 13px and values 17px. Thin dividers sit between fields only. Guests is not in the hero: it is a /spaces filter, and an existing `guests` param is carried through as a hidden input.
- **Search (phones and tablets):** one stacked ivory panel, 59px fields, a full-width 48px button with the arrow on the right. Max 480px wide, centred, standing low on the photo just above the controls, so the subject stays clear.
- **Headline:** none visible. The `h1` is for screen readers only; the photographs and the search open the page.
- **Controls:** bottom-right: ‹ 1 / 4 › and pause/play, 44px targets, thin ivory icons. The notice sits below them, except on tablets and sideways phones, where it is to their left.
- **Text on photos** is ivory in both themes. The search panel is ivory in both themes, with a copper (#b68570) button and ink text. Fixed tokens: `--color-sage-muted` for labels, `--color-sage-line` for dividers and `--color-copper-deep` for focus on the panel.
- **Photographs:** four Pexels photos, each in three framings cut from the original: the whole 3:2 photo for landscape screens, 3:4 for portrait tablets and 1:2 for portrait phones. Files are prebuilt by `scripts/hero-images.mjs` and served with `<picture>` (not `next/image`, which can't change the crop per screen). Landscape placement is set per photo: `position`, `wide` from 2:1, and `zoom` on screens squarer than 17:10 where the search would cover a face.
- **Scrim:** a gradient behind the header and one behind the controls (bottom-right from 64rem, a bottom band below). Each photo sets the strength of its control ground (`shade` in `hero.tsx`), fading with it. Nothing darkens the middle of the photo.
- **Foot blend (`.fh-blend`):** the bottom of the photo dissolves into `--bg`, where Collections begins, through one eased ten-stop mask. It is 24% of the hero tall (18% on upright large tablets; about 179px at least on phones). `--blend-mid` marks where photo and ground are equal. In the light theme the controls, notice and credit use `--fg`; the dark ground behind the controls is replaced by a light one so nothing turns grey. The dim layer of the date panel fades out at the same edge.
- **Slideshow (`HeroSlides`):** four photos, an 800ms ease-in-out opacity fade, a new photo every 6000ms. No zoom, parallax or sliding. Prev and next wrap around, and manual navigation restarts the timer. Rotation pauses on the pause button, while focus is in the search or the date panel is open (`HeroHold` context), and while the tab is hidden. Under `prefers-reduced-motion` it starts paused and changes instantly. The first image has `preload`. The second photo loads after the page has loaded. A photo fades in only once it is loaded, and shown images stay mounted. The counter is `aria-live="polite"` only while paused.

## Colours

All colours are semantic CSS variables in `src/app/globals.css` (`:root, .scheme-dark` for dark, `[data-theme="light"]` for light), mapped into Tailwind with `@theme inline`. Components never use hex values.

- **bg / surface:** page ground and raised panels (calendar popover).
- **fg / fg-muted:** primary and secondary text. Both pass AA on bg in both themes (dark 12.25:1 and 7.71:1, light 12.91:1 and 6.05:1).
- **line:** decorative hairlines. Dark #4a4d48 is derived (the brief gave no dark decorative border).
- **line-strong (#85877f):** functional borders: search-row separators, inputs. At least 3:1 on bg in both themes (4.08 and 3.16).
- **accent:** copper text accents: card labels, active and selected states, focus ring. Icons in the header are `fg` and turn copper on hover.
- **photo-ctrl / photo-ctrl-strong:** the dark ground of round icon buttons on photographs, at rest and on hover or when pressed. Ivory icons keep at least 3:1 even over pure white.
- **cta / cta-hover / on-cta:** the primary button. Dark: label 5.25:1. Light: 6.26:1.
- **gallery:** fullscreen photo viewer background.
- **.scheme-dark:** photo-backed bands (booking, plan, host) keep dark tokens in either theme, so text over photographs stays legible.
- Error colours (`error-line`, `error-text`) are separate semantic tokens and do not follow the palette.

## Typography

Three faces, one job each. Georgian characters always fall through to Noto Serif Georgian or Noto Sans Georgian, so a new Latin face never changes the Georgian voice.

| Face | Job | Where |
|---|---|---|
| Noto Serif (`--font-serif`) | The page speaking | Navigation, section titles (`.t-section`), names within a section (`.t-item`), sign-in, sign-up and coming-soon titles |
| Newsreader (`--font-hero`, `--font-hero-text`) | The brand and its listings | Wordmark, /spaces title, bar and cards, listing pages, booking, photo viewer |
| Noto Sans (`--font-sans`) | Reading and controls | Body (`.t-body`), labels, buttons, fields, captions |

- Cormorant Garamond (`--font-editorial`) is retired. Only the home booking planner, which is hidden in demo mode, still uses it, and it loads on demand. Don't add new uses.
- **Font files:** Noto Serif, Noto Sans and Newsreader load through `next/font`. The two Georgian faces and "Newsreader Italic" (the /spaces title and the viewer's place line, English only) are trimmed copies in `public/fonts`, declared in `globals.css`. Georgian is preloaded only on Georgian pages, the italic only on English /spaces. Georgian weights stop at 300–600, the italic at 300–400: for anything else, rebuild the file under a new version name.
- **Language rules** test the element itself (`.x:lang(ka)`), never an ancestor (`:lang(ka) .x`): `<html>` stays "ka" until hydration, so an ancestor test makes English pages jump.
- One section title size on the home page. A section needs no more emphasis than its photographs give it.
- No kicker or small label above a title.
- Text on phones is at least 12px on the listing pages. The hero notice and photo credit are 12px.
- Headings are upright, weight 300-400. No wide letter-spacing.
- Georgian is one step smaller than Latin with more leading (see `section-ka`, `item-ka`) and no negative letter-spacing.
- Navigation uses the serif to match the approved board.
- Sizes: see the front matter.

## Layout

- **Outer margin `--gr-m`:** one margin for every page, header and footer (`--pad` and `--fh-x` are aliases of it). Listing pages use their own, narrower column (`--sd-m`, see Components). 21px phones, 34px tablet, `clamp(34px, 7.08vw - 47px, 89px)` desktop (55 at 1440, 89 at 1920).
- **Navbar `--nav-h`:** 60px phones, 68px tablet, `clamp(68px, 2.71vw + 37px, 89px)` desktop (76 at 1440, 89 at 1920).
- **Home sections (`.hs`):** all share `--gr-m` and a `clamp(55px, 6.2vw, 89px)` bottom padding. Title to content is `clamp(21px, 2.36vw, 34px)`. Three-column rows and the /spaces grid use a 21px gap so their columns line up from section to section.
- **Collections:** a full-width section of its own, one screen less the navbar high, then 64px (42px on phones) to the next section. From the hero to its heading row: `--cw-gap`, 48–144px fluid, 160–200px from 2200px, 52px on sideways phones, its own padding included. It does not use `--gr-m`: its heading row is 76% wide, 1320px at most.
- **Atmosphere:** full-width ground; its content keeps the prototype's own container, 1600px at most with `clamp(20px, 5vw, 84px)` sides, not `--gr-m`. 66px (44px on phones) to the next section.
- Checked with no horizontal overflow at 320, 360, 390, 430, 640, 740, 768, 844, 1024, 1280, 1440, 1920, 2560, 3440 and 3840.

## Spacing

Fibonacci tokens `--space-1..8` = 5, 8, 13, 21, 34, 55, 89, 144px (in Tailwind classes: `mt-(--space-4)`). The hero, home sections, cards, menus and popovers use these steps. Listing pages and booking use them too.

## Screens and input

- **Upright phones:** one column, the approved stacked hero, slide controls above the notice, footer links in two columns.
- **Phones held sideways** (landscape, up to 500px tall, under 64rem): 52px navbar, the search as one row along the bottom with the photograph clear between; two-column menu and date sheet, Done always in view. The photo viewer keeps its filmstrip at the side: along the bottom it would leave the photo no height. Upright phones keep it along the bottom.
- **Upright large tablets** (from 64rem): the search bar sits at 25% of the hero, above the model's face.
- **Listing carousel:** never taller than 62% of the screen, so its counter stays in the first view.
- **From 2200px:** parts grow through one variable, `--big` (1.2, and 1.5 from 3200px), applied with CSS `zoom`. Apply it only to parts that hold no page margin and are not inside another zoomed part. Listing pages don't use `zoom`: their own sizes multiply by `--k` (the same 1.2 and 1.5), column included; only the shared calendar popover is zoomed. Content stops widening at 2560px and centres; hero, carousel and photo bands stay full-bleed.
- **Touch** is detected with `pointer: coarse` and `hover: none`, not width. Listing cards then always show their arrows and dots.
- Form text is at least 16px below 64rem; smaller text makes iPhones zoom the page.
- Menus (`details[data-pop]`, the phone menu included) close on an outside tap, Escape or a link.

## Shapes and depth

- Two radius tokens. `--radius-control` (4px, `rounded-control`): buttons, fields, search bars, menus, popovers, day and hour tiles. `--radius-photo` (8px): photographs and cards.
- Icon buttons on photographs are circles. The filmstrip keeps its own 12px frame and 8px picture. Full-bleed photographs (hero, listing carousel, booking and host bands) have square edges.
- Joined controls round only their outer corners (the /spaces bar and its button; the hero bar while its date panel is open).
- 1px borders only: `line` for hairlines, `line-strong` for fields, menus and popovers. No shadows, pills or glass.

## States and motion

- **Timing:** `--t` (200ms ease) for colour, background, border and small fades. `--t-photo` (400ms) for photographs. The hero crossfade and filmstrip keep their own timing.
- **Scroll reveal (`data-reveal=""` + `Reveals`):** a block fades up once, 24px (20px on phones), 700ms, `--t-reveal`, as it crosses the lowest tenth of the screen. Mark whole groups (heading row, carousel, panel), never single cards; only the three How it works steps stagger, by 60ms (`--reveal-order`). The Explore stack opens from slightly closed. Ambient lights never reveal (fading the blended Collections light dropped frames). The server sends blocks visible and only those still below the screen are hidden, so nothing flashes and no script means no hiding. It moves with `translate`, because `transform` belongs to the cards; never put it on an element with its own transition. Not in the hero, footer, search results, forms, calendars or booking.
- **Scrolling:** the browser's own, with `scroll-behavior: smooth` for anchors. No scroll library: Talkify, the motion reference, has none either.
- **Hover:** links and icons turn copper; filled buttons go one step (`cta-hover`); photographs scale 1.025 inside a still frame; arrows move 2–3px. Cards never lift.
- **Pressed:** buttons, days and hours darken slightly (`brightness(0.92)`).
- **Selected:** copper fill in calendars, ivory fill in the booking band, copper text in menus, a copper underline on the current language.
- **Disabled:** faded, `not-allowed` cursor. Everything else that can be clicked has a pointer.
- **Focus:** a 2px copper ring. On photographs, an ivory ring with a dark companion, so it shows on any picture in either theme.
- **Reduced motion:** no photo scaling, no arrow movement, instant slides. Scroll reveals are off and anchors jump.

## Components

- **Skip link (`.skip-link`):** the first Tab stop on every page; moves focus to `<main id="main">`.
- **Primary button (`.btn`):** 48px, control radius, 16px medium. Used by the host band and the sign-in forms; the hero, /spaces and booking buttons keep their own sizes with the same colours and states.
- **Not found:** `app/not-found.tsx` uses the same layout as the coming-soon pages, so it follows the site's theme and language.
- **Header:** FrameSpot · Explore · Collections · For hosts · Sign in (signed in: the account icon) · KA/EN · sun/moon icon, separated by space only. On phones: KA/EN, the icon and the menu. One theme switch per screen: it isn't repeated in the menu. The theme is stored in `localStorage["framespot:theme"]`. On home the header overlays the hero (see above). Elsewhere it is a block.
- **Account menu (`.account`):** shown only when signed in. A 21px outline profile icon, or the person's photo as a 30px circle, in a 44px target; a soft 44px circle appears behind it on hover and while open, never at rest. It keeps the width of the "Sign in" words, so the links beside it don't move. The panel is 280px, its right edge on the circle's: name (semibold) and email, hairline, Profile, Favorites, My bookings, My photos (admins also Review photos), hairline, Sign out in copper. 16px corners, faint border, `--surface` at 96% with a 14px blur, one soft shadow, 46px rows, 18px outline icons. It fades and moves 6px in 200ms, both ways; no motion under reduced motion. It follows the page theme even over the hero. From 48rem it sits in the bar; on phones the same rows end the menu.
- **Account pages (`/account`, `/account/favorites`, `/account/bookings`, `/account/photos`):** `AccountPage` gives the title and sends signed-out visitors to sign-in and back. Say plainly what doesn't work yet; never show sample bookings.
- **Admin pages (`/admin`, admins only):** `AdminPage` gives the navigation and title. Hairlines, no cards or shadows. Tables scroll sideways in their own region; the page never does. Filters fold into `<details>`. Every delete asks first and names what is lost.
- **Search field:** a `<label>` with the label text and a control stretched over the whole field, so the full field is clickable. The form submits GET to `/spaces` (`type`, `district`, `date`, `start`, `end`, plus `guests` if present). All are optional; `/spaces` keeps `date`, `start` and `end` in its URLs and listing links, and the listing booking starts from them. Nothing checks availability yet.
- **Month calendar (`MonthCalendar`, shared):** used by the hero date panel, the home booking section and listing booking. Monday first, past dates (Asia/Tbilisi) disabled, the title switches to a month-and-year grid. Selected day: muted copper `--color-champagne-deep` with ink text; today: a 1px copper outline; 4px radius. Arrow keys, Home/End and PageUp/PageDown (Shift for a year) move between days. Booking sections open it in `CalendarPopover` (outside click, Escape, 200ms fade).
- **Hero date panel (`HeroDateTime`):** the Date field is a button, not a native date input. From 64rem the panel hangs from the bar at the same width (calendar 38.2%, times 61.8%), the bar loses its bottom corners and the hero dims. Below 64rem it is a bottom sheet over a backdrop with Clear and Done stuck to its bottom. Whole hours, 24-hour: start 08:00–21:00, end 09:00–22:00; end hours not later than the start are disabled. Picked hours replace the "Date" caption; the value is DD/MM/YYYY. Closes on outside click, Escape and Done, keeping the values; Clear empties them.
- **Listing page (compact cinematic editorial, 2026-12-25):** one column, 1360px inside a 1440px container (8.6% side margins below that), carries the title, main photo, text, gallery and booking controls. Sections are 55px apart (34px below 860px, where the two-column parts stack).
  - **Title** `clamp(34px, 1.6vw + 28px, 60px)` (Georgian pages 30–56px), with the place and "Demo" (or the hourly price) right under it.
  - **Carousel:** `clamp(300px, 30.5vw, 480px)` high (3:2 on phones). The main photo is exactly the column, so the neighbours fill the page margins. Under it one row: counter left, "View all photos" right. No text goes on listing photographs: ivory failed on 14 of the 15 demo listings.
  - **About:** text (62 characters wide at most) beside label and value rows. A row appears only when the listing holds that value.
  - **Gallery:** four 3:4 photos of one size, 13px apart, no captions or badges. On phones one row to swipe, running off the screen edge.
  - **Crops:** the wide carousel cuts height and the portrait tiles cut width. `focus` on a photo (CSS object-position) says what to keep; set it when the centre crop loses the subject.
  - **Booking band:** facts on the left (38%), controls on the right (62%). Duration and guests, then total and action, share a row once the controls are wide enough (container queries, 616px and 544px).
- **Collections (`.cw`, approved prototype, 2026-12-26):** five 5:8 portrait cards on a ring, the chosen one in the middle. Exceptions here only: sans headings, pill link, glass arrow buttons, a soft card shadow and dimmed side photographs. Don't carry them to other sections.
  - **Depth:** scale 1, .72 and .57; centres at 0, ±.83 and ±1.46 card widths; one shared vertical middle. Card height `clamp(300px, min(54svh, 35vw), 560px)`. On phones one card (59vw) and the edges of its neighbours, without their names.
  - **Shape:** the recessed top-right corner is the SVG clip `#cw-notch`; the rating sits in it. It stays "☆ —" until real ratings exist.
  - **Room:** the cards hang in an open gallery made of CSS gradients only. `--bg` deepens towards the middle and the far sides; over it lie a light on the wall behind the chosen card, a light on the floor and a wide wash. All use bell-shaped falloffs and reach zero inside the section, so its top and bottom are plain `--bg` and no ring or seam shows.
  - **Tint (`.cw-glow`):** one per collection, cross-faded in 900ms from the moment it takes the middle: champagne bronze, sage, steel, amber beige, antique gold. Keep it faint: the photographs lead. In the light theme the wall and floor lights are near-white and only the wash around them is tinted.
  - **Floor shadows:** one soft ellipse under each card, 30% lighter per step back. The chosen card's lies lower, so it hangs higher. No reflections, visible floor or photograph; no track, counter or description.
  - **Movement** (`collections-walk.ts`): 600ms cubic ease-out on one continuous position for arrows, keys, drag, swipe and sideways wheel; vertical scrolling stays with the page. The script sets only the distance from the middle; CSS turns it into place, size and light.
  - **No `backdrop-filter`** on this page: it makes Chrome redraw all of the page's text without subpixel smoothing.
- **Atmosphere (`.at`, approved prototype, 2026-12-26):** four near-square cards on a ring, three in view, Vintage first. Kept apart from Collections on purpose: a serif heading, turned side cards, no notch, no rating, a quiet copper link.
  - **Depth:** neighbours at .81 scale, 89% of a card away, 7% lower, turned 8° and tilted 1.65°. The fourth card is hidden behind. Stage `clamp(306px, 30vw, 430px)`, card 32% × 88% of it, 14px corners.
  - **Ground:** a tonal gradient from `--bg` to `--bg` with a faint radial tint of the chosen atmosphere (gold, earth, green, steel), cross-faded in 650ms; .55 strength in the light theme.
  - **Movement** (`atmosphere-drift.ts`): 470ms plus 100ms per card, cubic ease-out, at most one card per drag. With a mouse, the middle photograph leans up to 5px towards the pointer; the card never moves.
  - **Names under 24px** need 4.5:1, so below 79rem the middle card keeps the deeper foot of its neighbours. At 641–800px the side names move in, clear of the stage edge.
  - It shares two covers with Collections (Casa Loma, Royal Pavilion), as approved.
- **Explore all spaces (`.fs`, approved prototype V20, 2026-12-26):** four listings as a floating stack, in this order: Villa Ephrussi, Palm House, Battersea, Casa Loma. List on the left, details on the right, one pill above. Its heading is for screen readers only; no instructions, counter or arrows.
  - **Choice:** pointing at or focusing a card or its row updates both panels and the ambient light together, and stays after the pointer leaves.
  - **Pull:** the chosen card moves at most 8px across, 18px down and 4px forward in 360ms; the rest dim by 3.5%. Only the surface moves. Its button stays put, so the pointer never loses the card. Touch and reduced motion have no pull.
  - **Photo preview:** a native dialog with the one main photograph in its own proportions, name, city and "Explore space". It rises from its card in 600ms and closes in 190ms. Not a gallery. On sideways phones the caption stands beside the photo.
  - **Ambient light:** one faint radial tint per listing on `--bg`, cross-faded in 900ms. The edges are plain `--bg`, so no seam shows.
- **Listing cards (`.ds-card`, same prototype):** 3:2 photo, three columns above 860px, two above 560px. With a mouse the card rises 4px, the photo grows 3%, border and title turn copper. Arrows and heart are `.glass`: 44px, blurred, the highlight follows the pointer. Dots, never numerals. A photo shows only once it has loaded.
- **Pill (`.pill`):** the dark button of these two designs. It fills with white from the left in 550ms and its text inverts with the fill.
- **How it works:** three steps on the same three columns: 28px copper line icon, `.t-item` title, muted body. On phones the icon sits beside the text.
- **Host band (`.hs-host`):** photograph with the section title, body and primary button on the shared margin.

## Accessibility

- WCAG 2.2 AA contrast, verified on the rendered page in both themes (numbers above). Disabled calendar days are exempt.
- Global focus ring in accent. The card focus ring is drawn on the photo.
- Buttons, fields and menu items are at least 44px. On touch screens hours, days and the date field are 44px tall at any width. Exceptions, all at least 24px or inline: with a mouse, calendar days (36–40px), hero and booking hours and the typed date; calendar days and week tiles are 36–42px wide on the narrowest phones; photo credit links are 29px tall.
- `prefers-reduced-motion` removes the crossfade, smooth scroll and filmstrip spring.

## Do's and Don'ts

- **Do** use the semantic variables. Add a token before adding a colour.
- **Do** keep photo-backed bands in `.scheme-dark`.
- **Do** test every type change in Georgian and English.
- **Do** label sample photos and listings as illustrative.
- **Don't** add filters, overlays or tints to photographs (Collections, Atmosphere and the Explore stack are the approved exceptions).
- **Don't** add shadows, pills, glass or decorative grids (Collections, Atmosphere, the Explore stack and listing cards are the approved exceptions).
- **Don't** autoplay the hero carousel.
- **Don't** use synthetic italics for Georgian.

## Voice and terms

Calm, short and factual. Say what a thing is and what to do next; no "unique", "timeless" or "creative destination". Never imply that a demo place can be booked or that an unbuilt feature works. Errors name the problem and the fix.

| Concept | English | Georgian |
|---|---|---|
| Address | you | შენ, never თქვენ |
| Listing | space | სივრცე |
| Where it is | location | ადგილი |
| Search action | Search, Find spaces | ძიება |
| No choice made | Any space, Any location, Any date | ყველა სივრცე, ყველა ადგილი, ნებისმიერი დღე |
| Asking for a time | Request to book | დაჯავშნის მოთხოვნა |
| Feature not built | isn't available yet | ჯერ მიუწვდომელია |
| Free time | availability | თავისუფალი დრო |
| Sample content | Demo | დემო, სადემონსტრაციო |
| Glasshouse | Glasshouse | ორანჟერეა |
| Style `luxury` | Grand interiors | დიდებული ინტერიერები |
