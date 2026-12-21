# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: guests.** Local photographers, content creators (Instagram/TikTok) and individuals, couples included, booking a space for a portrait, wedding, personal or content shoot in Tbilisi. They are price-sensitive and book short slots, often by the hour. Most of them browse and book on a phone.
- **Secondary: hosts.** Owners of visually distinctive spaces in Tbilisi, registered as companies (LLC) or individual entrepreneurs. Examples: boutique hotels, historic apartments, studios, restaurants, rooftops, gardens, wineries and industrial spaces. Hosts list spaces, set prices and availability, define house rules and manage bookings.
- **Internal: admins.** They moderate listings, create listings on a host's behalf, and manage hosts, bookings and per-host commission rates.

## Product Purpose

FrameSpot is a marketplace for discovering and booking spaces for photography, videography and creative productions in Georgia, starting in Tbilisi. Guests find a space by its look, compare prices, check availability and book by the hour or as a fixed-price package. Hosts earn from shoots without running their own booking process. FrameSpot earns a commission, charged to the host only, on each successful booking. Success means repeat bookings that stay on the platform, and a catalogue of curated Tbilisi spaces strong enough that guests start their search here.

## Positioning

- **Discovery by look and shoot data.** Guests search by visual style (Old Tbilisi, Soviet modernist, minimal, industrial, botanical…) and by details photographers need (light, ceiling height, power, capacity, hours). This replaces generic venue listings.
- **Curated Tbilisi supply.** An admin reviews every listing before it goes live. This includes spaces not offered anywhere else, such as historic apartments, wineries and modernist buildings.
- **Local trust and payments.** Georgian and English, prices in GEL, full secure online payment with automatic host payouts, and clear cancellation rules.
- **Priced for locals.** Short hourly bookings and packages that individual photographers and couples can afford.

## Operating Context

- **Guests:** search on a phone, compare a few spaces, check light and capacity for their shoot, then book or send a booking request. They talk to the host in in-app messages; contact details stay hidden until payment.
- **Hosts:** manage the calendar (weekly hours, blocked dates, buffer time), accept or decline requests, and track earnings from a dashboard.
- **Supply:** the first spaces come from manual onboarding by the founder, plus self-serve host signup with approval.

## Capabilities and Constraints

- **MVP capabilities:**
  - Search with style, district, type, price, capacity, date and amenity filters, plus a grid with an optional map view.
  - Listing pages.
  - Hourly pricing with minimum hours, and fixed-price packages.
  - Instant Book or Request-to-Book, set per listing.
  - Three cancellation presets: Flexible, Moderate and Strict.
  - Reviews, favourites and in-app message threads.
  - Host dashboard, admin moderation and admin panel.
- **Booking rules:** 30-minute booking granularity with buffer time between bookings. An account is required to book; browsing is public.
- **Money:** GEL only. Payment is a single full payment, split automatically by the payment provider. TBC Split Payment is the target. Payments are simulated until banking and legal checks are confirmed, and FrameSpot should not hold customer funds.
- **Languages:** Georgian is the default and English is second. The current preview is English-only; localization is postponed, not dropped.
- **Stack:** Next.js 16 (App Router, Cache Components), MongoDB with Mongoose, Better Auth, Cloudinary and Vercel.
- **Out of MVP:** events, crew-size pricing, day rates, add-ons, calendar sync, Russian and expansion beyond Tbilisi.
- Full decision log: `docs/PROJECT_BRIEF.md`.

## Brand Commitments

- **Name:** FrameSpot. It stays through any redesign. A proper logo comes before public launch.
- **Languages:** Georgian (default) and English. Every typeface must cover both Georgian and Latin.
- **Visual direction:** open. Gallery (A) in `docs/PROJECT_BRIEF.md` §9 is no longer binding (2026-12-17); treat it and the set-aside Contact Sheet redesign (local branch `impeccable-contact-sheet`) as evidence only, never as layouts, components or styles to reuse.
- **Preserved through the UI rebuild:** backend, data, booking logic, routes, localization, and the "sample listings" preview notice.

## Evidence on Hand

- **None yet.** There are no signed hosts, real listings, real photos, reviews, testimonials, booking numbers or press.
- Listings come from MongoDB (collection `spaces`). There are none until hosts or admins add them; the sample listings were removed on 2026-12-21.
- Photos are picsum.photos placeholders.
- Do not invent hosts, reviews, ratings, statistics or claims. Use clearly marked placeholders.

## Product Principles

1. **The space is the hero.** Photography of the space and the facts a shoot depends on come before platform chrome.
2. **Phone-first booking.** The main path, from discovery through evaluation to booking, must work one-handed on a phone.
3. **Keep the booking on the platform by earning it.** Use payment protection, clear cancellation rules, hidden contacts until payment, and reviews, rather than friction.
4. **Curated over crowded.** A smaller set of approved, distinctive spaces beats a large unreviewed catalogue.
5. **Honest money.** Show the full price, minimum spend and cancellation terms before payment. No hidden fees.

## Accessibility & Inclusion

- **Standard:** WCAG 2.2 AA.
- **Requirements this includes:** text contrast, visible keyboard focus, 44px touch targets, labelled controls and screen-reader announcements for state changes.
- **Typography:** must support both Georgian and Latin scripts.
