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
| Auth | Email + password via **Better Auth**; Google sign-in later |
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
Google sign-in · iCal/Google Calendar sync · paid add-ons · full-day rates · crew-size pricing tiers · colour-palette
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
          ──► Cloudinary (uploads via signed requests, delivery via CDN transforms)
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
- `hostProfiles` — userId, businessType (`llc | ie`), legalName, taxId, payout details, `commissionRate?`, verification status
- `spaces` — hostId, status (`draft | pending_review | published | rejected | archived`), bilingual title/description/rules,
  type, styles[], amenities[], district, location (GeoJSON, 2dsphere index) + public approximate point, capacity,
  photos[] (Cloudinary IDs, order, alt text), hourlyRate, minHours, packages[], bufferMinutes, weeklyHours,
  bookingMode, cancellationPolicy, rating aggregate
- `blockedPeriods` — spaceId, start, end, reason
- `bookings` — spaceId, guestId, hostId, start, end, package?, price snapshot (subtotal, commissionRate, commission,
  hostNet), status, cancellation policy snapshot, timeline of status changes
- `bookingSlots` — spaceId, slotStart (30-min), bookingId, expiresAt? — **unique index on (spaceId, slotStart)**
- `payments` — bookingId, provider, providerRef, amount, split {platform, host}, status, refunds[]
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
  endpoints, signed Cloudinary uploads, webhook signature verification, exact address hidden until confirmed,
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
