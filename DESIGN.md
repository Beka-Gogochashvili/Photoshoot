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

**Creative North Star: "Golden Ratio Editorial", photography first**

The home page opens on a fullscreen photograph, one of four that take turns, with the headline and the search on it. The Collections follow as film sleeves on graphite (dark) or pale grey (light). Everything below the hero sits on a solid Graphite Sage (dark) or warm stone (light) ground. Copper marks what can be pressed or what is current. Type is Noto Serif for headings and Noto Sans for text, with the Georgian Noto families as matched fallbacks, so both languages share one voice.

The Collections, the glass header, the phone search and Discover spaces follow a third prototype (2027-01-01). The hero follows a second approved prototype (2026-12-30). The lens hero before it is kept on the branch `archive/cinematic-lens-hero-v1`.

## Home hero

- **Frame (`hero.tsx`, `styles/hero.css`):** one screen, `100svh`, the same in both themes. No pinning, no scroll effects: the page scrolls on naturally. The only layer over the photographs is one still, neutral shade (35% black in the middle, 40% at the edge). No other gradient, blur or decoration, and none behind the header.
- **Photographs (`hero-slides.tsx`):** a fashion shoot, the Queluz palace, the mocha studio, the loft, in this order. Each has a phone, a tablet and a wide crop, made ahead by `scripts/hero-images.mjs` as AVIF and WebP. The first is preloaded; each next one loads a second after the last change. A photo is shown only once it is decoded, and fades in over the old one in 720ms, so there is never an empty or darker frame. No zoom and no parallax.
- **Clock:** 7 seconds a photo. The clock is the CSS fill of the current dot; when it is full, the next photo comes. There is no timer and no frame loop in JavaScript. The show waits while the search, the date panel or a dialog is in use, while the hero is off screen and while the tab is hidden. Dots choose a photo, the current dot stops and starts the show, sideways swipes change it. Under reduced motion it stands still until someone starts it. No arrows, pause button, counter or captions.
- **Headline and search (`hero-search.tsx`, `hero-search-form.tsx`):** one serif line above the bar. The bar is ivory in both themes, 1100px at most: Space type, Location, Date, button. Guests is not in it: an existing `guests` param is carried through as a hidden input. Up to 760px one glass button, "Where do you want to shoot?", stands for the bar; the headline is in the middle of the photo and the button low, within the thumb's reach.
- **Phone search sheet (`.sx`, `styles/search-sheet.css`):** one native dialog, charcoal or paper, 18px upper corners. Its rows open a list or the calendar inside the same sheet; a choice leads back to the rows. Escape and Back leave a list first, then the sheet. Closing keeps what was chosen. There is one form: the sheet fills the bar's own fields and submits it. Only its middle scrolls, so the title and the button stay in reach.
- **Shutter (`shutter.ts`, `styles/capture.css`):** autofocus brackets close in (155ms), a blade crosses the picture (65ms), the old page tears away and the new one settles in warm light (about 250ms). Only for the links of the home header that go somewhere. Never for signing in, the drawer, the search, the calendar, language, theme or the slideshow. Reduced motion skips it.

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
| Newsreader (`--font-hero`, `--font-hero-text`) | The brand and its listings | Listing pages, booking, photo viewer |
| Noto Sans (`--font-sans`) | Reading and controls | Body (`.t-body`), labels, buttons, fields, captions |

- Cormorant Garamond (`--font-editorial`) is retired. Only the home booking planner, which is hidden in demo mode, still uses it, and it loads on demand. Don't add new uses.
- **Font files:** Noto Serif, Noto Sans and Newsreader load through `next/font`. The two Georgian faces and "Newsreader Italic" (the /spaces title and the viewer's place line, English only) are trimmed copies in `public/fonts`, declared in `globals.css`. Georgian is preloaded only on Georgian pages, the italic only on English /spaces. Georgian weights stop at 300–600, the italic at 300–400: for anything else, rebuild the file under a new version name.
- **Language rules** test the element itself (`.x:lang(ka)`), never an ancestor (`:lang(ka) .x`): `<html>` stays "ka" until hydration, so an ancestor test makes English pages jump.
- One section title size on the home page. A section needs no more emphasis than its photographs give it.
- No kicker or small label above a title.
- Text on phones is at least 12px on the listing pages.
- Headings are upright, weight 300-400. No wide letter-spacing.
- Georgian is one step smaller than Latin with more leading (see `section-ka`, `item-ka`) and no negative letter-spacing.
- Navigation uses the serif to match the approved board.
- Sizes: see the front matter.

## Layout

- **Outer margin `--gr-m`:** one margin for every page, header and footer (`--pad` and `--fh-x` are aliases of it). Listing pages use their own, narrower column (`--sd-m`, see Components). 21px phones, 34px tablet, `clamp(34px, 7.08vw - 47px, 89px)` desktop (55 at 1440, 89 at 1920).
- **Navbar `--nav-h`:** 60px phones, 68px tablet, `clamp(68px, 2.71vw + 37px, 89px)` desktop (76 at 1440, 89 at 1920).
- **Home sections (`.hs`):** all share `--gr-m` and a `clamp(55px, 6.2vw, 89px)` bottom padding. Title to content is `clamp(21px, 2.36vw, 34px)`. Three-column rows and the /spaces grid use a 21px gap so their columns line up from section to section.
- **Collections:** a full-width section of its own that begins where the hero ends, without a gap. It does not use `--gr-m`. From 2200px it grows through `--big` in its own sizes, not CSS `zoom`.
- **Atmosphere:** full-width ground; its content keeps the prototype's own container, 1600px at most with `clamp(20px, 5vw, 84px)` sides, not `--gr-m`. 66px (44px on phones) to the next section.
- Checked with no horizontal overflow at 320, 360, 390, 430, 640, 740, 768, 844, 1024, 1280, 1440, 1920, 2560, 3440 and 3840.

## Spacing

Fibonacci tokens `--space-1..8` = 5, 8, 13, 21, 34, 55, 89, 144px (in Tailwind classes: `mt-(--space-4)`). The hero, home sections, cards, menus and popovers use these steps. Listing pages and booking use them too.

## Screens and input

- **Upright phones:** one column, footer links in two columns.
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

- **Timing:** `--t` (200ms ease) for colour, background, border and small fades. `--t-photo` (400ms) for photographs. The hero, the shutter, the Collections and the filmstrip keep their own timing.
- **Scroll reveal (`data-reveal=""` + `Reveals`):** a block fades up once, 25px, 700ms, `--t-reveal`, as it crosses the lowest tenth of the screen. Mark whole groups (heading row, carousel, panel), never single cards; only the three How it works steps stagger, by 60ms (`--reveal-order`). Ambient lights never reveal (fading the blended Collections light dropped frames). The server sends blocks visible and only those still below the screen are hidden, so nothing flashes and no script means no hiding. It moves with `translate`, because `transform` belongs to the cards; never put it on an element with its own transition. Not in the hero, footer, search results, forms, calendars or booking.
- **Scrolling (`smooth-scroll.tsx`, every page):** notches of a mouse wheel are eased (79ms time constant). Touch, trackpads, keys, the scrollbar, anchors (`scroll-behavior: smooth`), form fields, open dialogs and menus and areas that scroll by themselves stay with the browser. Off under reduced motion. No scroll library.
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
- **Header:** logo left; right, Spaces · Collections close beside the theme switch (43×23 pill, white thumb, moon or sun; 34×19 on phones; 44px target), KA/EN and Sign in as an outlined pill with a person icon (signed in: the account icon), with thin lines between them. How it works and For hosts are in the account drawer. On phones: KA/EN, the theme switch, the icon and the menu. The theme is stored in `localStorage["framespot:theme"]`. Elsewhere than on home it is a block.
- **Logo (`logo.tsx`):** one colour, the text's own: a seven-blade aperture and the wordmark in Noto Sans, "Frame" regular and "Spot" bold. Vector and real text. Header and footer.
- **Header on home (`styles/nav.css`):** transparent over the top of the hero, and scrolls away with it, so it never crosses the headline or the search. Autofocus corners close in on the link under the pointer. Once the hero has gone (`float-header.tsx`) it slides in as a solid full-width bar that stays, in the colours of the /spaces header (`--nav-h`: 72px, phones 64px, sideways phones 52px). The links go through the shutter. Letters and colours: `styles/look.css`. On /spaces the header is solid and sticky too.
- **Search in the header (`nav-search.tsx`, home only):** a quiet field, "Start your search", 520px at most, with a copper lens button. A click grows it in 340ms into the hero's own white form (`HeroSearchForm`), while the links step away and the page dims (50%, light theme 38%). From 1280px it opens in the same row, and the bar grows to 88px; below that it opens in a second row under the logo. Phones show the hero's three-field panel there, and its bottom sheets. It starts from the hero's choices and keeps its own when closed. The cross, Escape, a click on the dimmed page, 80px of scrolling or leaving by Tab dismiss it. On phones the bar holds the mark, the search, the account and the menu; the theme switch is in the menu and the languages in the account drawer. No movement with reduced motion.
- **Account drawer (`account-drawer.tsx`, `.drawer`):** opens from the Sign in pill, or from the person's picture (38px in a 44px target) when signed in; on phones both are one 44px icon. A native modal dialog at the right edge, 410px or 95% of the screen, sliding in over a dark backdrop in 280ms, both ways; no motion under reduced motion. Signed out: Sign in, Sign up. Signed in: name and email, Profile, Favorites, My bookings, My photos (admins also Review photos and the admin panel) and Sign out. Both: List your space, Help (How it works) and the other language. It follows the page theme. The page behind must not move by a pixel: scrolling is locked and the room of the scrollbar kept.
- **Sign-in dialog (`auth-dialog.tsx`, `.auth-dialog`):** every link to /sign-in or /sign-up opens it over the current page, and signing in leads back there. A native modal dialog, 480px, in the page's own colours: title, Google, the email form, and the way to the other form. Escape, the backdrop and × close it. The pages stay for direct visits, returns from Google and visitors without JavaScript.
- **Account pages (`/account`, `/account/favorites`, `/account/bookings`, `/account/photos`):** `AccountPage` gives the title and sends signed-out visitors to sign-in and back. Say plainly what doesn't work yet; never show sample bookings.
- **Admin pages (`/admin`, admins only):** the approved prototype V5, a warm room apart from the public site. All of it lives in `src/app/styles/admin.css` (`.adm*`) and applies only while an admin page is open; the public header and footer step aside there.
  - **Light:** the background is the only decoration: warm charcoal with an orange glow at the bottom left and a broad amber-brown one at the bottom right (light theme: warm paper with the same two, faint). It belongs to the frame, so it stays put while pages change and scroll. Never blurred or animated.
  - **Colour:** surfaces `#201f1c`, `#2a2824`, `#32302b` (dark), `#f6f2eb`, `#efe9e0`, `#e7dfd3` (light). Copper marks the current place and links, cream the one main action. Green, amber and rose mean good, waiting and stopped, always next to a word.
  - **Type:** Noto Sans Georgian for Georgian, Segoe UI or the system font for Latin and figures, 15px; page titles 29px. The serif is for the wordmark only. Figures are tabular.
  - **Frame:** one rounded frame: a 66px header and a 246px menu that folds to 72px and is a drawer under 720px. From 1100px the page scrolls inside the frame.
  - **Pages:** `AdminPage` gives the title and actions; `ui.tsx` holds the blocks (table, tabs, pager, status, figures, empty state). Tables become cards at 1000px. Filters live in the address and apply at once. Bookings have tabs (all, confirmed, awaiting, cancelled) and show all time until a period is chosen; photo review has an All tab, but opens on the waiting ones.
  - **Records:** spaces, partners, bookings and users open in a dialog over the page (`#booking-<id>`), and Back steps through them. The page underneath keeps its place and filters.
  - **Money:** `₾1,234.50` in both languages, from `ledger.ts` only. A sum nobody recorded is "—", never 0. A balance says it is as of now, not of the chosen period. Money collected is never called revenue.
  - **Rules:** every delete asks first and names what is lost. Rejecting a photo keeps its image. Show people's words, not stored ones. Motion is 150 to 250ms and off with reduced motion.
- **Search field:** a `<label>` with the label text and a control stretched over the whole field, so the full field is clickable. The form submits GET to `/spaces` (`type`, `district`, `date`, `start`, `end`, plus `guests` if present). All are optional; `/spaces` keeps `date`, `start` and `end` in its URLs and listing links, and the listing booking starts from them. Nothing checks availability yet. The hero panel is warm white in both themes (`#fdfcfb`) with a copper button (`#a0684b`, dark enough for white text); phones show location, then type and date, then the button, and each field opens the sheet at its own choices.
- **Month calendar (`MonthCalendar`, shared):** used by the hero date panel, the home booking section and listing booking. Monday first, past dates (Asia/Tbilisi) disabled, the title switches to a month-and-year grid. Selected day: muted copper `--color-champagne-deep` with ink text; today: a 1px copper outline; 4px radius. Arrow keys, Home/End and PageUp/PageDown (Shift for a year) move between days. Booking sections open it in `CalendarPopover` (outside click, Escape, 200ms fade).
- **Hero date panel (`HeroDateTime`):** the Date field is a button, not a native date input. With a mouse, from 64rem wide and 700px high, the panel stands on the bar at the same width (calendar 38.2%, times 61.8%) and the hero dims. On phones the same calendar and hours (`DateTimeChoice`) stand in the search sheet. Elsewhere it is a bottom sheet over a backdrop with Clear and Done stuck to its bottom. Whole hours, 24-hour: start 08:00–21:00, end 09:00–22:00; end hours not later than the start are disabled. Picked hours replace the "Date" caption; the value is DD/MM/YYYY. Closes on outside click, Escape and Done, keeping the values; Clear empties them.
- **Listing page (compact cinematic editorial, 2026-12-25):** one column, 1360px inside a 1440px container (8.6% side margins below that), carries the title, main photo, text, gallery and booking controls. Sections are 55px apart (34px below 860px, where the two-column parts stack).
  - **Title** `clamp(34px, 1.6vw + 28px, 60px)` (Georgian pages 30–56px), with the place and "Demo" (or the hourly price) right under it.
  - **Carousel:** `clamp(300px, 30.5vw, 480px)` high (3:2 on phones). The main photo is exactly the column, so the neighbours fill the page margins. Under it one row: counter left, "View all photos" right. No text goes on listing photographs: ivory failed on 14 of the 15 demo listings.
  - **About:** text (62 characters wide at most) beside label and value rows. A row appears only when the listing holds that value.
  - **Gallery:** four 3:4 photos of one size, 13px apart, no captions or badges. On phones one row to swipe, running off the screen edge.
  - **Crops:** the wide carousel cuts height and the portrait tiles cut width. `focus` on a photo (CSS object-position) says what to keep; set it when the centre crop loses the subject.
  - **Booking band:** facts on the left (38%), controls on the right (62%). Duration and guests, then total and action, share a row once the controls are wide enough (container queries, 616px and 544px).
- **Collections (`.cw`, prototype of 2027-01-01, `styles/collections.css`):** five photographs in clear film sleeves on a fan, the chosen one in the middle. Exceptions here only: sans section heading, condensed mastheads, glass arrow buttons, shadows. Don't carry them to other sections.
  - **Sleeve:** a dark 5:8 sleeve with a print inside: FS number and FRAME SPOT above, the place as a masthead in its own ink, 35 MM and the city below. At rest one still, even light lies on it. With a mouse a strip of the collection's own photographs slides out behind the chosen sleeve.
  - **Ground:** graphite `#1c1e1e` or `#f5f5f2`. No beams, grain or coloured light.
  - **Movement** (`collections-walk.ts`): 600ms cubic ease-out on one continuous position for arrows, keys, drag, swipe and sideways wheel; vertical scrolling stays with the page. The script sets only the distance from the middle; CSS turns it into place and size. The chosen sleeve leans towards the mouse.
  - **Click:** a side sleeve comes to the middle; the middle one opens the same address as the link below it.
  - **Phones:** one sleeve with its neighbours' edges, and five position ticks instead of arrows.
  - **No `backdrop-filter`** on the arrows above 640px: it makes Chrome redraw all of the page's text without subpixel smoothing.
- **Atmosphere (`.at`, approved prototype, 2026-12-26):** four near-square cards on a ring, three in view, Vintage first. Kept apart from Collections on purpose: a serif heading, turned side cards, a quiet copper link.
  - **Depth:** neighbours at .81 scale, 89% of a card away, 7% lower, turned 8° and tilted 1.65°. The fourth card is hidden behind. Stage `clamp(306px, 30vw, 430px)`, card 32% × 88% of it, 14px corners.
  - **Ground:** a tonal gradient from `--bg` to `--bg` with a faint radial tint of the chosen atmosphere (gold, earth, green, steel), cross-faded in 650ms; .55 strength in the light theme.
  - **Movement** (`atmosphere-drift.ts`): 470ms plus 100ms per card, cubic ease-out, at most one card per drag. With a mouse, the middle photograph leans up to 5px towards the pointer; the card never moves.
  - **Names under 24px** need 4.5:1, so below 79rem the middle card keeps the deeper foot of its neighbours. At 641–800px the side names move in, clear of the stage edge.
  - It shares two covers with Collections (Casa Loma, Royal Pavilion), as approved.
- **Discover spaces (`.dr`, prototype of 2027-01-01, `explore-rail.tsx`, `styles/discover.css`):** one row of 4:5 photo cards, five on a desktop, with name and city on the photo. It is a native scroll row with snapping; the arrows move one card and disappear at the ends. Villa Ephrussi, Palm House, Battersea and Casa Loma lead.
  - **Card:** heart above right; with a mouse, dots show the listing's other photographs, fetched only then. Arrow keys move between cards; the dots are not Tab stops.
  - **Photo preview (`.fs-preview`):** a click closes the shutter with focus corners on the card, then a native dialog shows that photograph in its own proportions, name, city and "Explore space". Not a gallery. On sideways phones the caption stands beside the photo.
- **Colours and letters on home and in Behind the Frame (`styles/look.css`, prototype, 2027-01-02):** ground `#1c1e1e`, text `#f5f4f0`, muted `#c2c4c3`, copper `#e5b390` (light: `#f5f5f2`, `#232525`, `#585c59`, `#934924`). Georgia for headings and names, Arial for the rest; Georgian letters stay Noto. Other pages keep the site's own tokens.
- **Shot at FrameSpot (`.st`, prototype, `components/shots/`, `styles/shots.css`):** the photographer's view of the spaces, right after Discover, between two hairlines. Left 30%: "Shot at" in copper italic over a large "FrameSpot", a label, one sentence, a dark button that turns white, and a pager that goes round: `01–06 / 12` and two thin chevrons, no line. Right 65%: pages of 3×2 photographs, 8:9; up to 970px 2×2.
  - **Card:** the photograph with "01 · Name" and the city on a shade at its foot, always. Nothing else goes on it. Corners 1px. With a mouse only the photograph grows 3%.
  - **Pager:** range, hairline with a copper part, two bare arrows. Native scroll snapping; vertical scrolling stays with the page.
  - **Truth:** a photograph not taken at the space says "Similar space", on the card and in the viewer. Demo frames carry "Demo" and never reach the live site, where the section stays away below six approved customer photographs.
- **Behind the Frame (`/shot-at-framespot`, `.sg`, `styles/shot-gallery.css`):** the photographs in their own proportions in 4, 3 or 2 columns, clean until hovered or focused. `shot-layout.ts` works the places out on the server, so nothing is measured and nothing jumps. With a mouse from 900px neighbouring columns drift up to 48px apart while scrolling (CSS only; off with reduced motion and on weak computers). Filters appear only for kinds that exist. The page has its own plain bar (back, theme, language) instead of the site header, and it scrolls away. On hover a tile names the photographer and the space.
- **Photograph viewer (`.sv`, `shot-viewer.tsx`):** photograph on near-black at the left (phones: above), credit, space, more photographs and "View space" at the right. The switch compares the photograph with the space; the space's photo loads only when asked for, with its own credit.
- **/spaces (prototype of 2027-01-02, `styles/spaces.css`, `components/discovery.tsx`):** results 60%, map 40%; two cards beside the map, more when it is hidden, one on phones. Under the header one row stays on screen (`spaces-bar.tsx`): keywords (`q`), the search in short once its panel has scrolled away, filters, map. Style, sort, price and amenities are in one dialog, a bottom sheet on phones. Price, capacity and sort by price show only when the listings have them.
- **Listing cards (`card-photos.tsx`):** 16:10 photo, corners 10px, no border or shadow. With a mouse, resting on a card steps through its photos, dots follow, leaving returns to the cover; touch swipes. None of it under reduced motion.
- **Map (`components/spaces/`, `styles/spaces-map.css`):** Leaflet, loaded only when the map shows. A pill with the hourly price, or the name where there is none; pills that would overlap become "5 spaces" and open on click. The dark theme filters the tiles. Ctrl/⌘ + wheel zooms, a plain wheel scrolls the page.
- **Rows of cards (`drag-scroll.ts`):** native scrolling plus a mouse drag that starts after 7px and never opens a card; the vertical wheel is left alone.
- **Pill (`.pill`):** the dark button of these two designs. It fills with white from the left in 550ms and its text inverts with the fill.
- **How it works:** three steps on the same three columns: 28px copper line icon, `.t-item` title, muted body. On phones the icon sits beside the text.
- **Host band (`.hs-host`):** photograph with the section title, body and primary button on the shared margin.

## Accessibility

- WCAG 2.2 AA contrast, verified on the rendered page in both themes (numbers above). Disabled calendar days are exempt.
- Global focus ring in accent. The card focus ring is drawn on the photo.
- Buttons, fields and menu items are at least 44px. On touch screens hours, days and the date field are 44px tall at any width. Exceptions, all at least 24px or inline: with a mouse, calendar days (36–40px), hero and booking hours and the typed date; calendar days and week tiles are 36–42px wide on the narrowest phones; photo credit links are 29px tall.
- `prefers-reduced-motion` stops the slideshow and removes the shutter, eased scrolling and the filmstrip spring.

## Do's and Don'ts

- **Do** use the semantic variables. Add a token before adding a colour.
- **Do** keep photo-backed bands in `.scheme-dark`.
- **Do** test every type change in Georgian and English.
- **Do** label sample photos and listings as illustrative.
- **Don't** add filters, overlays or tints to photographs (Collections, Atmosphere and the Discover cards are the approved exceptions).
- **Don't** add shadows, pills, glass or decorative grids (The home header and phone search, Collections, Atmosphere, the Discover cards and listing cards are the approved exceptions).
- **Don't** bring decoration, captions or controls onto the hero photographs beyond the dots.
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
