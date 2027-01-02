# FrameSpot — Project Brief & MVP Plan

_Last updated: 2026-12-14 · Status: Discovery complete, visual direction approved (Gallery)_

## 1. Vision

FrameSpot is a marketplace for discovering and booking distinctive spaces for photography, videography and
creative productions in Georgia — starting in Tbilisi. Guests find spaces by **visual style**, compare prices,
check live availability and book by the hour or via fixed-price packages. Hosts list spaces, set pricing and
availability, define house rules and manage bookings from a dashboard.

**Positioning:** a premium photography/lifestyle magazine fused with a modern booking marketplace. Discovery by
*look* (old Tbilisi, Soviet modernist, industrial, botanical…) and shoot-specific details (light, ceiling height,
power) is the differentiator versus generic venue platforms.

**Revenue:** commission on successful bookings, charged to the host only (configurable per host).

## 2. Decision log

| Area | Decision |
|---|---|
| Primary customer | Local photographers, creators, individuals & couples (portraits, weddings, personal shoots, IG/TikTok). High volume, price-sensitive, short bookings |
| Supply acquisition | Both: admins can create listings on a host's behalf **and** self-serve host signup, with approval |
| Host types | Companies (LLC) and Individual Entrepreneurs only (no unregistered private individuals in MVP) |
| Payments | Full payment online in one transaction; provider auto-splits commission → FrameSpot, remainder → host (target: **TBC Checkout Split Payment**). FrameSpot should not hold funds. **MVP uses a simulated payment provider** behind an abstraction |
| Commission | Paid by host only; default rate in platform settings, overridable per host |
| Booking mode | Per listing: Instant Book or Request-to-Book |
| Pricing | Hourly rate + minimum hours; fixed-price packages |
| Messaging | Simple in-app threads per inquiry/booking + email notifications; contact details hidden until paid |
| MVP extras | Reviews & ratings, favorites, 3 cancellation presets (Flexible / Moderate / Strict) |
| Accounts | Required to book; browsing is public |
| Auth | Email + password and Google via **Better Auth**. A Google login does not join an existing password account until email verification exists |
| Discovery | Photo-first grid with filters + optional map view (Leaflet + free tiles) |
| Filters | Space type & visual style; price, capacity, district, date/time availability; shoot amenities |
| Availability | Weekly opening hours + blocked periods + buffer time; 30-min booking granularity |
| Moderation | New/edited listings require admin approval |
| Languages | Georgian (default) + English; `/ka/…`, `/en/…` |
| Currency | GEL only |
| Images | Cloudinary |
| Admin | Custom, role-protected `/admin` inside the Next.js app |
| DB | MongoDB Atlas + Mongoose; Zod for input validation |
| Hosting | Vercel |
| Brand | Editorial & minimal primary, subtle warm Georgian character. Large imagery, whitespace, refined editorial type, warm neutral backgrounds, charcoal text, restrained terracotta/earthy accent. No gradients, glassmorphism, generic SaaS look or stereotypical ornaments. **Three concepts to be presented for approval first** |
| Team / timeline | Solo developer + Claude, no fixed deadline — quality over speed |
| Visual identity | **Concept A · Gallery** chosen (2026-12-14). Canvas: https://claude.ai/artifact/Hs2WCqcwbtPpQGX5djRxqj |
| Shoot data | Borrowed from Concept B: a one-line spec strip on listing cards (light · ceiling · capacity) and a specs row on listing pages |
| Logo | Instrument Serif wordmark for now; proper logo before public launch |
| Dark mode | Not in MVP; tokens named semantically so it can be added later |
| Phase 1 approach (2026-12-14) | Visual-first: English-only preview of home, search and listing on static sample data, refined in the browser. Database, auth, localization and backend logic are **postponed, not removed**. Stack is Next.js 16.5 (Cache Components on). i18n will use Next's built-in dictionary pattern (`src/i18n`, Georgian + English dictionaries already written) instead of next-intl |
| Phase 2 start (2026-12-21) | MongoDB Atlas (database `framespot`) through the official `mongodb` driver; Mongoose and Zod are deferred until listings are written from forms. Better Auth email + password with database sessions (collections `user`, `session`, `account`), `role` defaults to `guest`. Email verification is skipped for now (users can sign in right after sign-up; `emailVerified` stays false). Sample listings removed: pages read the `spaces` collection, which starts empty |
| Demo locations (2026-12-23) | 15 real places with 150 Wikimedia Commons photos (FrameSpot Licensed Gallery Pack) served as listings in demo mode (default; `DEMO_LISTINGS=off` returns to MongoDB). The switch lives in the spaces repository, so /spaces, the hero search, nav, home collections, atmospheres and Discover share one dataset; nothing is written to MongoDB. Each place has a type, styles and a country (`src/modules/demo/locations.ts`); in demo mode the location filter lists countries, and controls needing missing data (price, guests, amenities, price sort) are hidden or disabled. No price, capacity, host, rating or availability is invented. Detail pages at `/spaces/<slug>` keep the gallery unchanged and show photo credits instead of booking; `src/proxy.ts` returns a real 404 for unknown slugs. |
| Home atmosphere and discover sections (2026-12-23) | One continuous page ground and the collection cards' margins; no text on photos. Discover shows three curated listings (Ephrussi, Biltmore, Palau) with the same `SpaceCard` as /spaces (`src/components/space-card.tsx`). No "All collections" link: there is no collections index page. |
| Typography system (2026-12-23) | Noto Serif for page headings (approved over Cormorant Garamond), Newsreader for the brand and listings, Noto Sans for text; Cormorant Garamond retired from every visible page after a side-by-side comparison (it stays only in the hidden home booking planner). All home sections share one title size, margin and rhythm. Details in DESIGN.md. |
| Performance (2026-12-23, approved) | AVIF first at quality 90 (Next encodes it at 56, chosen by comparing crops), WebP for older browsers, optimized photos cached 31 days: give a replaced photo a new file name. Georgian fonts and the Newsreader italic are self-hosted trimmed files in `public/fonts` (OFL). Splitting the hidden booking planner out of the home bundle was tried and dropped: it added 2 KB. |
| Design polish (2026-12-23, approved) | Listing photo labels moved off the photo into the caption row: 14 of 15 listings failed contrast at some size, and ivory text over a pale photo needs a ground of about 60% black. Two radius tokens (4px controls, 8px photos), one page margin everywhere, one 200ms state timing. The second "View all photos" link under the carousel was removed (the Gallery heading has the same action). Rules are in DESIGN.md. |
| Hero photographs (2026-12-23, approved) | Four Pexels photos replace the Wikimedia ones. Prebuilt AVIF and WebP in three framings, up to 3840px wide, so a 4K screen gets native detail, a phone never downloads a landscape file, and no visitor waits for a 4K encode. AVIF quality 66 (58 for the grainy loft photo), chosen by comparing crops at 100%. |
| Responsive design (2026-12-23, approved) | Each kind of screen gets its own arrangement instead of a scaled desktop; the rules are in DESIGN.md, "Screens and input". Reasons for the main choices: sideways phones have width but no height, so the search becomes one row and the filmstrip stays at the side; Collections became rows on phones because a sideways row hid two of three choices; from 2200px type grows and content stops at 2560px, because fixed sizes left tiny text beside huge photographs. Known limit: 131 of the 150 demo photographs are only 1280px wide, so they are soft when shown large on 4K and high-density desktop screens; sharper copies must be taken from the original sources. |
| Simplification (2026-12-23, approved) | Removed only what was proven unused: 11 old hero and site images, 5 Next.js starter icons, the old search page's components and styles, a second spacing scale, unused colour names and 48 unused texts per language. All removed images are in git (commit `6e53773`). On screen, two repeats went: the theme switch inside the phone menu (it is in the header beside it) and the Opéra Garnier photo that appeared in both Collections and Atmosphere (Atmosphere now shows the Royal Pavilion). **Kept on purpose, although unused today:** `booking-panel.tsx` (the only interface for packages and instant booking), `src/i18n/proxy.deferred.ts` (planned /ka and /en addresses), the home booking planner (hidden in demo mode), and the texts for listings, cancellation policies, packages, instant booking, host sign-up, account and page description. **Later tasks:** sharper copies of the 131 demo photos that are 1280px wide; decide on `public/images/spaces/sololaki-sample/` (6 images from the Phase 03 design pack, 1.1 MB, not shown and not credited). |
| Copy and localization (2026-12-23, approved) | Georgian addresses the reader as „შენ“ everywhere, sign-in included. Glasshouses are „ორანჟერეა“, and the Luxury style is labelled "Grand interiors" / „დიდებული ინტერიერები“ (its URL value stays `luxury`). One phrase for the missing feature: "Booking isn't available yet" / „დაჯავშნა ჯერ მიუწვდომელია“. Demo listings say they are real places in other countries. The home host section and /hosts say listing isn't open, and Terms and Privacy say they aren't published. Date, booking and sign-in messages name the problem and the next step. Open: the hero line, browser titles and step 1 of "How it works" still say Tbilisi while the demo listings are abroad. Place names stay in their original spelling. Wording rules are in DESIGN.md, "Voice and terms". |
| Compact listing pages (2026-12-25, approved) | The page felt zoomed in at 100%: at 1440 it was 2830px long, now 2075px. Layout rules are in DESIGN.md, "Listing page". Choices: one shared column instead of three different left edges; four portrait photos replace the golden-ratio mosaic; the full-gallery action sits only under the carousel, because a second identical link would be 130px below it; "About the space" shows type and style (and area, ceiling, light, amenities on real listings). Header and footer keep the site-wide margin, so the logo doesn't move between pages. The full-screen viewer, filmstrip and booking logic are unchanged. Three demo galleries swapped one photo (Ephrussi, Palm House, Opéra Garnier: near-duplicates or blur). |
| Collections carousel (2026-12-26, approved) | The approved prototype (FrameSpot-Collections-Handoff) replaces the three collection cards. Five collections, each checked against its filter: historic buildings 10, gardens 3, industrial 2, vintage 7, grand interiors 8. Georgian names follow the approved prototype, so this section says სათბურები where the rest of the site says ორანჟერეა. Ratings stay "☆ —" until real ones exist. Sizes grow from 2200px like the rest of the site; the prototype does not. |
| Atmosphere carousel (2026-12-26, approved) | The approved prototype (FrameSpot-Atmosphere-Handoff) replaces the four atmosphere tiles. Same photos and filters as before, each checked: luxury 8, vintage 7, botanical 4, industrial 2. Georgian names stay the site's own (დიდებული ინტერიერები, not the handoff's suggestion). Its movement code is separate from Collections so that approved section stayed untouched. |
| Hero to Collections transition (2026-12-26, approved) | The foot of the hero photograph blends into the page ground in both themes (CSS only, one extra layer). In the light theme the text standing on the blend is dark instead of ivory: slide controls, notice and credit everywhere, and the subtitle from 1024px. The headline stays ivory. Photographs, layout, search and Collections are unchanged. |
| Explore all spaces and listing cards (2026-12-26, approved) | The approved V20 prototype (FrameSpot-Explore-Spaces-Handoff) replaces "Spaces to discover" with a floating stack of four listings and a one-photo preview, and restyles the cards on /spaces. Search, filters, counts and URLs are unchanged. As in the prototype, the home section no longer shows the demo notice: it stays in the hero, on /spaces and on each listing. If the four demo listings are missing (real listings), the featured ones fill the stack. Details are in DESIGN.md. |
| Space between hero and Collections (2026-12-26, approved) | The heading stood 20–70px below the hero and felt compressed. It is now 49px on small phones, 54px at 390, 82px at 768, 132px at 1440, 169px at 2560 and 200px at 4K. The space is a margin in the page colour, so the hero, the blend and everything in Collections keep their geometry. |
| Hero, Option B "functional minimalism" (2026-12-26, in progress, more hero changes to come) | The large serif headline and subtitle are gone. A small replacement headline was tried and then removed at the owner's request, so the hero shows only the photograph, navigation, search and controls. The heading remains for screen readers and search engines. The bar moved from 42% to 48% of the hero; on phones and tablets it stands low, clear of the model's face. The profile icon in its navigation was later replaced by the account menu. |
| Collections light and depth (2026-12-28, approved) | The flat ground became a softly lit virtual gallery: light behind the chosen card and on an unseen floor, a contact shadow per card, darker far sides. The tint follows the chosen collection in 900ms. Dark and light themes are designed separately. Cards, sizes, movement, photographs and spacing are unchanged. |
| Scroll reveal (2026-12-29, approved) | Groups on the home and listing pages fade up once as they enter the screen (24px, 700ms). Scrolling stays the browser's own: Talkify, the owner's reference, uses no scroll library and settles at the same speed, so Lenis was not added. Rules in DESIGN.md. |
| Cinematic hero, home navigation, Collections studio and wheel easing (2026-12-29, approved) | The approved browser prototype (brief V17) replaces the photo slideshow. The hero is a camera lens that opens on scroll onto the listings as film sleeves, with negatives, a photo preview, a black-and-white switch and a camera shutter. The visible headline is back. Collections keep their five filters and get the prototype's studio light. Mouse-wheel notches are eased on every page, which replaces "scrolling stays the browser's own" above. Kept from production on purpose: the date and time panel, the search parameters, sign-in and language in the navigation, a light capsule in the light theme, and the page colour at the end of Collections. The prototype shows no "illustrative photos" notice in the hero, so the hero has none: it stays on /spaces and on each listing. Rules in DESIGN.md. |
| Hero lens, logo and header refresh (2026-12-30, approved) | From the approved reference (FrameSpot-Hero-Handoff): a photographic dark lens whose nine blades open mechanically, a one-colour aperture logo, a slim header with centred links, and a blue-charcoal ground. The owner limited the reference to these four: the headline, search bar, B&W switch, arrow, counter and carousel arrows stay exactly as approved on 2026-12-29. |
| Hero animation performance and background (2026-12-30, approved) | Same design and choreography, less work per frame: sleeves are drawn once and only move or fade, the fade into the Collections is a rising gradient instead of a mask. The background gets still photographic grain and a soft lamp behind the lens. A reduced quality mode for slow devices was measured and not built: it did not make the carousel faster. |
| First visit and early clicks (2026-12-30, approved) | The first way from the hero into the Collections no longer freezes: the section is drawn once ahead, too faint to see, and its photos still load only when needed. A click on the date field before the page is ready now opens the calendar as soon as it can, unless the visitor has moved on. |
| Fullscreen photography hero (2026-12-30, awaiting final approval) | Replaces the lens hero with four fullscreen photographs that change by themselves, after a second approved prototype. The search bar is wider (1100px) and stacks on phones. Sign in and the profile picture open an account drawer instead of a page or a menu. A support contact is left out until there is a real address. The lens hero is kept whole on `archive/cinematic-lens-hero-v1` (tag `hero-cinematic-v1-preserved`); none of it ships. |
| Glass header, phone search sheet, film Collections and Discover row (2027-01-01, awaiting final approval) | After a third prototype, which governs looks only; `docs/HOMEPAGE_BEHAVIOUR.md` lists every behaviour kept and every difference. The phone search is one button and one sheet instead of three stacked fields, so the photograph stays visible. Dates and times stay although the prototype had dates only. The floating stack of four listings became a scrolling row with all demo listings (the featured ones once real listings exist). The header glass is darker than the prototype, so its text stays readable over white photos. |
| Shot at FrameSpot and Behind the Frame (2027-01-01, approved 2027-01-02) | After the approved prototype. The photographs are the approved customer photos (`shootPhotos`), newest first; no new collection, field or admin page. Only photos shared from now on count, because earlier ones were given for the page of their space only; the upload page now names the gallery too. Until six exist, the live site shows no section and the gallery says it is empty. On 2027-01-02 the user asked for the prototype's exact look and photos. So home and the gallery use its colours and letters (`styles/look.css`), and local and preview builds show its frames (`demo/frames.json`, `DEMO_SHOTS`), labelled demo: stock portraits and weddings with the prototype's invented names on the home page, "Similar space" in the gallery and viewer. None of them reach the live site. Five of the prototype's photo credits were wrong and are corrected; one photo (a green bottle) had no findable source and is another by the same photographer. Not stored yet, so not shown for customer photos: photographer's name, kind of shoot, photo size. |
| Shot at FrameSpot on the live site (2027-01-02, approved 2027-01-02) | Replaces the rule above that the demo photos stay off the live site. The owner asked for the section there with photos we may use. Every source licence was checked. The invented names are gone: a card shows the kind of shoot and the photographer, and the label says "sample photos, not FrameSpot shoots". A branded perfume bottle was replaced by a photo of Kew's Temperate House. The home page keeps the samples until six customer photos are approved; the gallery shows customer photos from the first one. |
| Hero search, Spaces page with map, sticky search (2027-01-02, approved 2027-01-02) | After the owner's prototype, which governs looks only. FrameSpot had no map before; the owner chose Leaflet with OpenStreetMap tiles. Demo places stand at their real coordinates (Wikidata/Wikipedia, in `demo/locations.ts`) and show names, not prices; real listings use `approxLocation` and their hourly rate. The tile server is set by `NEXT_PUBLIC_MAP_TILES_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION` and `NEXT_PUBLIC_MAP_MAX_ZOOM`: OpenStreetMap's own server is for light use, so choose a provider before real traffic. Visitors' browsers ask the tile server directly, which the privacy page must say. Left out of the prototype: ratings, invented prices, the drawn map. |
| Account menu (2026-12-28, approved) | Signed out: the words "Sign in". Signed in: a profile icon that opens a panel with name, email, Profile, Favorites, My bookings and Sign out (owner's reference). The owner chose to create the three pages now, without database changes: Profile is read only, Favorites lists the hearts saved in this browser, My bookings says there are none because booking isn't open. Signed-out visitors are sent to sign-in and back. A failed sign-out says so and keeps the person signed in. Also fixed: on phones the menu opened off screen on every page but home. |
| Photo uploads (2026-12-28) | Cloudinary, sent through our server, so the checks can't be skipped: only JPG, PNG, WebP or HEIC judged by the file's first bytes, at most 2 MB (larger photos are refused), and 20 uploads per person in 10 minutes, then a 15-minute block. Photos are stored as WebP (quality 85), at most 2560 px, without camera metadata. Every signed-in user can change their profile photo (no separate couple role). Anyone signed in can share photos of a shoot, because bookings aren't stored yet; require a completed booking once they are. Shared photos (collection `shootPhotos`, 40 per person) are public on the space page only after an admin approves them at `/admin/photos`. Rejecting or taking down a photo deletes the image. Admins are users whose `role` is `admin` in MongoDB. Without the three `CLOUDINARY_*` keys the upload forms are hidden. |
| Admin panel (2026-12-28) | `/admin` shows statistics for each MongoDB collection; each has a table with filters and view, create, edit and delete. All of it is generated from one definition, `src/modules/admin/collections.ts`: add new collections there. Every page, read and write checks the role in the database. Session tokens, password hashes, OAuth tokens and verification values are never sent to the browser. Google accounts and rejected photos can't be edited. Admins can't delete themselves or drop their own role. Deleting a user also deletes their sessions, accounts and photos. No audit log yet. |

## 3. MVP scope

### In scope
**Guests**
- Browse home page (curated collections, styles, districts), search grid + map, filters
- Listing page: gallery, description, style tags, amenities, house rules, packages, pricing, cancellation policy,
  approximate location (exact address after booking), reviews, availability picker
- Booking flow: choose date/time or package → price breakdown → (mock) payment → confirmation / host request
- Account: bookings (upcoming/past), cancel with automatic refund calculation, messages, favorites, reviews

**Hosts**
- Host onboarding: business type (LLC / IE), legal name, tax ID, payout details (stored for future TBC recipient setup)
- Listing wizard: type, styles, amenities, photos (Cloudinary upload, reorder, cover), bilingual text, capacity,
  hourly rate + minimum hours, packages, buffer, weekly hours, blocked dates, house rules, booking mode,
  cancellation preset
- Dashboard: booking requests (accept/decline), calendar, upcoming bookings, messages, earnings overview
  (gross / commission / net), reviews

**Admin**
- Moderation queue for listings (approve / request changes / reject)
- Create & manage listings on behalf of hosts
- Users & hosts (verification status, per-host commission rate)
- Bookings & payments overview, manual cancellation/refund
- Taxonomy management (space types, styles, amenities, districts — bilingual)
- Platform settings (default commission, buffer defaults)

**Platform**
- Georgian/English UI, SEO (metadata, sitemaps, hreflang, structured data), responsive, accessible (WCAG AA)
- Transactional email (Resend) in both languages
- Simulated payment provider with the same interface as the future TBC adapter

### Out of scope (post-MVP backlog)
iCal/Google Calendar sync · paid add-ons · full-day rates · crew-size pricing tiers · colour-palette
search · events · Russian language · real-time chat · native apps · nationwide / international expansion ·
private-individual hosts · guest service fee · multi-currency display

## 4. Architecture

```
Browser ──► Next.js (App Router) on Vercel
             ├─ React Server Components: pages, SEO, data reads
             ├─ Server Actions / Route Handlers: mutations, webhooks
             ├─ Better Auth  (sessions, email/password, roles)
             ├─ Domain services (booking, pricing, availability, payments)
             │     └─ PaymentProvider interface ─► MockProvider (MVP) │ TbcSplitProvider (later)
             └─ Vercel Cron: expire unpaid holds / unanswered requests, mark bookings completed
          ──► MongoDB Atlas (Mongoose; Better Auth shares the same client)
          ──► Cloudinary (uploads through our server, delivery via CDN transforms)
          ──► Resend (transactional email)
          ──► MapTiler/OSM tiles (Leaflet)
```

**Stack:** Next.js (latest stable, App Router, TypeScript strict) · Tailwind CSS · shadcn/ui (Radix primitives,
restyled to the brand) · next-intl · Better Auth · Mongoose · Zod · React Hook Form · Cloudinary · Resend ·
Leaflet · date-fns-tz (all times in `Asia/Tbilisi`) · Vitest + Playwright · ESLint/Prettier · GitHub Actions.

**Structure:** one Next.js app, modular by domain (`src/modules/{auth,spaces,booking,payments,messaging,reviews,admin}`),
each with its models, services, validation schemas and UI. Business rules live in services, not in components or
route handlers, so they are testable and reusable from server actions, webhooks and cron.

### Core data model (collections)
- `users` (Better Auth) — role: `guest | host | admin`, locale
- `hostProfiles` ("partners" in the admin panel) — name, contactName, email, phone, userId? (unique; a partner can exist before its login), businessType (`llc | ie`), legalName, taxId, payout details, `commissionRate?`, status (`active | pending | suspended | archived`), notes
- `spaces` — hostId, status (`draft | pending_review | published | suspended | archived`; missing means published), bilingual title/description/rules,
  type, styles[], amenities[], district, location (GeoJSON, 2dsphere index) + public approximate point, capacity,
  photos[] (Cloudinary IDs, order, alt text), hourlyRate, minHours, packages[], bufferMinutes, weeklyHours,
  bookingMode, cancellationPolicy, rating aggregate
- `blockedPeriods` — spaceId, start, end, reason
- `bookings` — reference, spaceId, guestId, hostId (hostProfiles), copies of the names (spaceTitle, hostName, guestName), start, end, package?, price snapshot (subtotal, commissionRate, commission,
  hostNet), status, cancellation policy snapshot, timeline of status changes
- `bookingSlots` — spaceId, slotStart (30-min), bookingId, expiresAt? — **unique index on (spaceId, slotStart)**
- `payments` — bookingId, provider, providerRef, amount, split {platform, host}, status, refunds[] {amount, at, split}, payout {status, dueAt, transferredAt}
- `disputes` — bookingId, openedBy, reason, status (`open | in_review | resolved`), history[]
- All money is a whole number of tetri. The contracts are typed in `src/modules/admin/records.ts`
- `conversations` / `messages` — participants, spaceId, bookingId?, read state
- `reviews` — bookingId (unique per direction), author, target, rating, text
- `favorites` — userId, spaceId
- `taxonomies` — kind (`spaceType | style | amenity | district`), slug, labels {ka, en}
- `platformSettings`, `auditLogs`

### Key design points
- **No double bookings:** creating a hold inserts one `bookingSlots` document per 30-min block (including buffer)
  inside a transaction. The unique index makes a conflicting insert fail atomically. Unpaid holds expire (TTL/cron
  after ~15 min).
- **Booking state machine:** `pending_payment → confirmed` (instant) or `pending_payment → awaiting_host →
  confirmed | declined | expired`; then `confirmed → completed | cancelled_by_guest | cancelled_by_host`. Every
  transition goes through one service function that also triggers payments, refunds, emails and audit logs.
- **Price snapshots:** price, commission rate and cancellation policy are copied onto the booking at creation, so later
  changes by hosts or admins never affect existing bookings.
- **Payment abstraction:** `createCheckout`, `getStatus`, `refund(amount)`, `handleWebhook`. The mock provider shows a
  fake checkout page and fires the same webhook flow, so switching to TBC is an adapter swap.
- **Security:** role checks in services (not only middleware), Zod on all inputs, rate limiting on auth and booking
  endpoints, checked photo uploads, webhook signature verification, exact address hidden until confirmed,
  audit log for admin actions.

## 5. Roadmap

| Phase | Goal | Main deliverables |
|---|---|---|
| **0. Brand & design** | Approve the visual identity | 3 design concepts → chosen direction → design tokens, typography (Georgian + Latin pairing), key screens (home, search, listing, checkout, host dashboard) |
| **1. Foundations** | Production-ready skeleton | Repo, Next.js + TS + Tailwind + shadcn, next-intl (ka/en), Mongo connection, Better Auth + roles, layout/shell, CI, Vercel previews, env management |
| **2. Supply** | Spaces can be created and approved | Taxonomy admin, host onboarding, listing wizard, Cloudinary uploads, moderation queue, admin "create on behalf" |
| **3. Discovery** | Guests can find and evaluate spaces | Home, search with filters + map, listing page, SEO, favorites |
| **4. Booking engine** | Guests can book | Availability engine, pricing, slot locking, instant & request flows, mock payments, cancellation and refund logic, cron jobs, emails |
| **5. Dashboards & messaging** | Both sides can manage bookings | Guest account, host dashboard + calendar + earnings, message threads, notifications |
| **6. Trust & admin** | Operable marketplace | Reviews, admin bookings/payments/users/commissions, audit log, reports |
| **7. Hardening & soft launch** | Ready for real users | Accessibility & performance passes, security review, legal pages (terms, privacy, host agreement), analytics, error monitoring, staging with first real hosts |
| **8. Real payments** | Live money | TBC split adapter, recipient onboarding, refunds, reconciliation — after legal/banking confirmation |

Each phase ends with a demo and a review of decisions before the next one starts.

## 6. Risks, challenges & things I'm pushing back on

1. **Thin margin on host-only 10% commission.** Payment fees (~1.5–2.5%) will likely come out of FrameSpot's share,
   leaving ~8%. That's fine for validation; revisit (higher default, or a guest fee) once there's traction. The
   per-host rate gives room to negotiate.
2. **TBC split payments are unverified for our use case.** Need to confirm: recipient requirements (TBC account?
   IBAN at any bank? IE/LLC registration), whether pre-authorization is supported (needed for request-to-book: hold
   funds until host accepts), how partial refunds split, fees, and settlement timing. **Fallback** for request-to-book
   if pre-auth is unavailable: host accepts first, guest then has X hours to pay.
3. **Legal/regulatory.** Confirm with a Georgian lawyer that split-at-source avoids payment-service licensing, plus
   VAT on commission (if FrameSpot is VAT-registered), host agreement, terms and privacy policy.
4. **Cold start.** The product only works with ~30–50 high-quality listings in Tbilisi at launch. Plan the manual
   onboarding effort (and professional photography of spaces) in parallel with development.
5. **Platform leakage.** Mitigated by hidden contacts until paid, payment protection, reviews and cancellation rules
   — but expect some.
6. **Vercel Hobby forbids commercial use** — upgrade to Pro (~$20/mo) before taking real bookings.

## 7. Estimated running costs

| Service | Development | Early production |
|---|---|---|
| Vercel | Hobby — $0 | Pro — ~$20/mo |
| MongoDB Atlas | M0 — $0 | Flex/M10 — ~$10–60/mo |
| Cloudinary | Free tier | Free → ~$90/mo plan as photos grow |
| Resend | Free (3k emails/mo) | Free → $20/mo |
| Map tiles (MapTiler) | Free tier | Free tier likely sufficient |
| Domain | ~$15/yr | ~$15/yr |

## 8. Open questions (to resolve as we go)
- Domain name and trademark check for "FrameSpot" (Georgia / international)
- Minimum booking lead time (e.g. 12h ahead?) and how far into the future bookings are allowed
- Request-to-book response window (24h?)
- Are reviews public immediately, or after both sides submit (double-blind)?
- Exact taxonomy lists (space types, styles, amenities, districts) — draft to be prepared in Phase 2
- Analytics & error monitoring choice (e.g. Plausible/Umami, Sentry free tier)

## 9. Design foundations (Concept A · Gallery)

**Colour tokens**

| Token | Hex | Use |
|---|---|---|
| `bg` (Paper) | #F5F1EA | Page background |
| `surface` | #FFFFFF | Cards, forms, listing body |
| `muted` (Bone) | #E9E2D6 | Subtle fills, dividers on white |
| `border` | #DDD5C8 | Hairline rules |
| `text` (Charcoal) | #1E1C1A | Primary text, outline buttons |
| `text-muted` (Graphite) | #5C5650 | Labels, secondary text (passes AA on Paper and white) |
| `accent` (Terracotta) | #A4482A | Primary actions, active states only. White text on it passes AA |

**Type**
- Display: Instrument Serif (400, with italic), falling back to Noto Serif Georgian for Georgian glyphs
- UI and body: Instrument Sans (400/500/600), falling back to Noto Sans Georgian
- Labels: 12 px uppercase, 0.12em tracking, Graphite (Latin only; Georgian has no case, so Georgian labels use a 13 px regular weight instead)

**Principles:** photos dominate; hairline rules instead of boxes and shadows; square corners; one accent, used
sparingly; text on photos always gets a solid dark scrim (no gradients).

## 10. Next step
Either design the remaining key screens in the Gallery style (search + filters + map, checkout, host dashboard and
listing wizard, mobile), or start **Phase 1 · Foundations** and design screens just in time per phase.
