---
version: 1
slug: "src-app-admin-page-tsx"
primary_target: "src/app/admin/page.tsx"
related_targets: ["src/app/admin/[collection]/page.tsx","src/app/admin/finances/page.tsx","src/app/admin/moderation/page.tsx"]
---

# Admin panel brief (2026-12-29)

**Mode:** Operate. **Audience:** FrameSpot's admins, one or two people, daily, at a laptop in office light or in the evening, sometimes on a phone. Georgian first, English equal.
**Job:** see the money of a period and what is owed, clear the photo queue, find a booking, space, partner or person, fix a record.
**Proof:** only what the database holds. A part that isn't connected yet says so; it never shows sample figures.
**Visual source of truth:** the prototype the owner approved ("V5"). Its look is binding, its data and logic are not. The look is recorded in DESIGN.md, "Admin pages".

**Scope:** `src/app/admin/**`, `src/components/admin/**`, `src/app/styles/admin.css`, `src/i18n/admin/**`. The public site stays as it is.

**States:** not connected, empty, no match, loading, error, expired session, read-only record, saved, deleted, long Georgian labels, 25 rows and more.

**Open decisions:** commission rates, refund split, payout schedule. The panel shows what is recorded and works nothing out.
