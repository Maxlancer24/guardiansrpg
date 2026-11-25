# Player guide update — 25 November 2026

This update uses the current parent game checkout. It does not read player data,
credentials or live event configuration, and does not deploy the bot.

## Content and presentation

- The homepage leads to guided combat, with illustrated character and raid updates.
- All thirteen combat reference lessons and two team lessons remain available in
  native expandable sections. Direct links open their lesson; the full reference
  can be expanded at once. Native sections also work without JavaScript.
- Mastery branch purchases are separate from the active branch. Owned branches
  can be switched for free outside battle. One-path prices do not include both.
- Balthier, Saya and Joan have six current stages, acquisition requirements,
  examples, limitations and qualitative learning guidance. Artwork comes from
  current game portraits, with provenance beside the WebP derivatives.
- The portal story boundary is scenes 1–26: chapter I, 1–14; chapter II, 15–26.
- Mordane's guide explains Henry/Morgan, target choices, two lives, persistent
  crew state and phase-II bombardment. It does not announce a live raid opening.
- Last Pulse has a guaranteed once-per-battle save and next-action attack damage
  exhaustion, without reducing healing or Parry defense. Last Vigil can prepare
  Ultra Focus from existing Focus after interrupted Rest, without healing/doses.
- The normal Ultra Focus attack does not add the ordinary Rest ×1.5 punishment.
- Progression guidance covers the account-aware Kiosk recommendations, daily
  alternative routes, weekly completion and Bonds/Warden's Cache.

Both English and Spanish are generated from the same sources. Historical changelog
entries remain dated and are grouped under Previous updates.

## Source evidence

`content-review-20261125.json` records the files reviewed for these specific
mechanics. `assets/updates-20261125/mastery-sources.json` also records the three
special mastery sources and portrait provenance; `mordane-sources.json` records
the current raid artwork and extracted frames.

The November 9 manifest is a separate historical review. It is intentionally not
rewritten to claim that every later change in all older source files was audited.
`current-data.js` retains that date for unrelated catalogs; only the two reviewed
gear entries were refreshed here. New pages/sections carry their own update date.
Server switches, account eligibility, live stock and rewards still come from the
published game panels.

## Validation

- `node scripts/check-journey-update.cjs`: source hashes, English/Spanish at
  1440/390/320px, lesson expansion and deep links, current content, new art,
  native no-JavaScript access and screenshots.
- Existing combat guide, field guide and visual checks cover calculator behavior,
  catalog filters, map/dialog navigation, light theme and static HTML.
- Guided tutorial checks cover the health/stats introduction and real first rounds.
- `node scripts/build-static.cjs` generates all 104 bilingual route documents.

QA artifacts are outside the published checkout in `../qa/website-20261125`.
