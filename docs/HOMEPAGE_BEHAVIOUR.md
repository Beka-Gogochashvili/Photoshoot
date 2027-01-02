# Homepage behaviour contract

Recorded from the approved local code before the glass Collections and Discover work (2027-01-01). The application owns behaviour;
the reference prototype only governs looks. "Check" says what a regression test must still show.

| Control | Behaviour in the app | Prototype difference | Decision | Check |
|---|---|---|---|---|
| Header links, logo | `NavLink`: plain click on home goes through the shutter; modified clicks and reduced motion are native | Hardcoded Vercel URLs | Keep the app's links | URL, history, one shutter, Ctrl+click untouched |
| Theme switch | Icon button, stored in `framespot:theme` | Sliding switch | Sliding switch since 2027-01-02, same storage | Survives a reload |
| Language | Server action and cookie; on phones also in the account drawer | Client-only text swap | Keep | `html[lang]` and all copy change |
| Account | Drawer with real name, email, picture, role links | Simulated modal | Keep | Signed in and signed out rows |
| Hero slideshow | 4 photos, 7 s, dots pause and play, swipe, pauses while search or a dialog is open | Same, no pause button behaviour | Keep | Order, no blank frame, pauses |
| Space type, location | `type` and `district` in a GET to `/spaces` | Prototype arrays | Keep fields and options; on phones each field opens the sheet at its own choices | Same query string on both layouts |
| Date and times | `date`, `start`, `end`; Tbilisi time; past hours off; end after start; one year ahead | Date only | Keep dates and times everywhere | Same values, error text, early tap |
| Closing the date panel | Keeps the values; Clear empties them | Same | Keep; the phone sheet does the same | Reopen shows the choice |
| `guests` in the URL | Carried through the home search | Missing | Keep | Hidden field present |
| Collections side card | Comes to the middle | Same | Keep | No navigation |
| Collections middle card | Nothing; the link below opens the collection | Opens a sample modal | Opens the same address as the link below it | Same URL as the link |
| Collections arrows, keys, drag, swipe, sideways wheel | One continuous position, loops, page scroll stays free | Native scroll on phones, no loop | Keep the app's movement; phones get position ticks instead of arrows lying on the photo | Each input moves one card; vertical swipe scrolls |
| Collections address | `/spaces?type=…` or `?style=…` | None | Keep | Filters applied on `/spaces` |
| Discover data | Four picks, or the featured listings once real ones exist | 15 hardcoded places | The same picks lead, then the rest of the demo catalogue; with real listings, the featured ones | No repeated card, real slugs |
| Discover card click | Quick preview with the photo, then "Explore space" | Ten-photo modal | Keep the quick preview; it shows the photo the card was showing | Dialog, Escape, focus returns, listing URL |
| Explore all spaces | `/spaces` | Vercel URL | Keep | `/spaces` |
| Favourites | `localStorage` `framespot:saved`, per device, signed in or not; immediate, so never pending | Separate `fs-discover` key | The app's own button and store | Shows in `/account/favorites` and on `/spaces` |
| Shot at FrameSpot (added 2027-01-01) | New section: a photograph opens the viewer, the pill opens `/shot-at-framespot` through the shutter | Plain link, invented place names | Sample photos show the kind of shoot and the photographer, never an invented place, and the label says they are not FrameSpot shoots; the page of photographs is kept on the way back | Paging, focus return, Back restores place |
| Price, rating | Not shown on the homepage; nothing is rated yet | None | Nothing invented; the empty rating place on the old collection cards is gone | No made-up value |
