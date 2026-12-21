# PROGRESS.md: Geo Learn

Current state: **Stage 3 country-identification quiz complete. Waiting for OK before further work.**
Run it: `npm install`, `npm run build:data`, `npm test`, `npm run dev`.

## Checklist

- [x] Requirements analysed, stack chosen
- [x] MVP scope and architecture defined
- [x] Clarifications 1 to 4 folded into the design (2026-12-21)
- [x] Final plan approval
- [x] Stage 1: scaffold, data build script, matching report, SOURCES.md (5 data tests pass, Vite build OK)
- [x] Stage 2: interactive map and country info panel (165 selectable features, 12 inert unsupported shapes)
- [x] Stage 3: country-identification quiz, round logic, tests and quiz UI
- [ ] Stage 4: Leitner modes, storage with recovery, tests, progress screen, styling
- [ ] Stage 5: README, error handling pass, final check

## Decision log

| Date | Decision | Why |
|---|---|---|
| 2026-12-21 | Vite + vanilla JS + Leaflet + localStorage + Vitest | Smallest stack that shows mapping, data and education design |
| 2026-12-21 | Canonical id is ISO alpha-3. REST Countries is the master list and shapes are attached to it | One source of truth for identity |
| 2026-12-21 | Shape matching tries `ISO_A3`, `ISO_A3_EH`, `ADM0_A3`, then cross-checks `ISO_A2`. Unresolved shapes fail the build until listed in `overrides.json` | No silent mis-matches, and only reported exceptions are hand-mapped |
| 2026-12-21 | Master countries without a shape stay in capital and flag quizzes | Microstates are missing at 110m detail |
| 2026-12-21 | Cards are per `(type, country)`. A card is created on first answer, counts as box 1 while unseen, and a correct first answer goes to box 2 | Each type has independent history |
| 2026-12-21 | Learn mode draws unseen cards, Review mode draws due cards. Neither is padded | Clear, testable rules |
| 2026-12-21 | Round has unique cards, 4 valid options, lookalike flags excluded, and short rounds are allowed | Fair questions, no invalid data |
| 2026-12-21 | Countries with 0 or several capitals are excluded from the capital quiz | Simplest safe rule (shortcut) |
| 2026-12-21 | Storage load backs up raw data before any reset, falls back to `lastgood`, warns the user, and offers a raw download if recovery fails | Progress is never silently lost |
| 2026-12-21 | Used mledoze/countries directly instead of the REST Countries API (same data, works offline). Licence is ODbL, confirmed | Offline build and a verified licence |
| 2026-12-21 | Non-independent shapes (Greenland, Antarctica, etc.) are kept as inert background with `id: null` | Avoids holes in the map |
| 2026-12-21 | Added `core/countries.js`, `overrides.json`, `lookalikes.json`, `SOURCES.md` and `tests/storage.test.js` | Required by the clarifications |
| 2026-12-21 | Stage 2 map uses static local data, supports one selected country, and leaves unmatched shapes inert | No network requests or data changes |
| 2026-12-21 | Stage 3 adds a 10-question click-the-country quiz with one attempt per question and in-memory scoring | Reuses the existing classified Leaflet map; quiz logic stays pure |

## Stage 1 results

- 194 countries, 165 with shapes, 29 without (listed in `data-report.md`).
- 3 overrides, 0 unresolved, 0 conflicts. France and Norway matched through `ISO_A3_EH`, no hand mapping.
- All 194 have flag files.

## Stage 2 results

- 177 map features: 165 selectable countries and 12 unsupported shapes.
- Country selection can be toggled off, switched, or cleared from the info panel.
- The panel shows country name, capital fallback, and an available local flag; no map tiles or network data are used.
- Verification: 11 Vitest tests pass, `npm run build` succeeds, and browser checks confirmed selection, switching, unsupported-shape clicks, and deselection.

## Stage 3 results

- Quiz rounds draw 10 unique ids from the 165 selectable countries; smaller eligible sets are supported by the pure round logic.
- Correct answers score 1 point. Wrong answers and skips reveal the correct country without adding a point.
- Verification: 19 Vitest tests pass, `npm run build` succeeds, and browser checks covered correct/wrong answers, skip, grey-shape clicks, round finish, replay, exit, and Explore selection.
- Capital and flag quiz modes, persistence, spaced repetition and high scores remain planned; they were not part of this stage's implementation.

## Plan changes from v1

- Stage estimates: 1 is now 45 min (was 30), 3 is 45 min (was 40), 4 is 55 min (was 40).
- Storage and high scores move to Stage 4. Stage 3 shows the round score only.
- Everything else is unchanged.

## Open risks

1. Kosovo, Taiwan, Palestine and Western Sahara are not quizzed, because the master list does not mark them independent. Change this only if you want it (it needs an override plus a master-list rule).
2. South Africa is excluded from the capital quiz (3 capitals).
3. 29 microstates have no shape at 110m detail, so they appear in capital and flag quizzes only.
4. Lookalike flag list is hand-picked and may need additions after playtesting.
