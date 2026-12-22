# PROGRESS.md: Geo Learn

Current state: **Stage 8 implemented and awaiting approval.**
Run it: `npm install`, `npm run build:data`, `npm test`, `npm run dev`, `npm run build`.

## Checklist

- [x] Requirements analysed, stack chosen
- [x] MVP scope and architecture defined
- [x] Clarifications 1 to 4 folded into the design (2026-12-21)
- [x] Final plan approval
- [x] Stage 1: scaffold, data build script, matching report, SOURCES.md (5 data tests pass, Vite build OK)
- [x] Stage 2: interactive map and country info panel (165 selectable features, 12 inert unsupported shapes)
- [x] Stage 3: country-identification quiz, round logic, tests and quiz UI
- [x] Stage 4: capital and flag multiple-choice quizzes on the shared engine (26 tests pass, Vite build OK)
- [x] Stage 5: persistence and spaced repetition
- [x] Stage 6: high scores and progress view
- [x] Stage 7: app-wide UI/UX refinement, including OS theme support (theme acceptance passed)
- [x] Stage 8: README, flag load-error feedback, error-handling review and final check (implemented and awaiting approval)
- [x] Stage 8 scope decision: last-good auto-restore and corrupted-data download dropped; `lookalikes.json` not built

## Decision log

| Date | Decision | Why |
|---|---|---|
| 2026-12-21 | Vite + vanilla JS + Leaflet + localStorage + Vitest | Smallest stack that shows mapping, data and education design |
| 2026-12-21 | Canonical id is ISO alpha-3. REST Countries is the master list and shapes are attached to it | One source of truth for identity |
| 2026-12-21 | Shape matching tries `ISO_A3`, `ISO_A3_EH`, `ADM0_A3`, then cross-checks `ISO_A2`. Unresolved shapes fail the build until listed in `overrides.json` | No silent mis-matches, and only reported exceptions are hand-mapped |
| 2026-12-21 | Master countries without a shape stay in capital and flag quizzes | Microstates are missing at 110m detail |
| 2026-12-21 | Cards are per `(type, country)`. A card is created on first answer, counts as box 1 while unseen, and a correct first answer goes to box 2 | Each type has independent history |
| 2026-12-21 | Learn mode draws unseen cards, Review mode draws due cards. Neither is padded | Clear, testable rules |
| 2026-12-21 | Quiz rounds use unique eligible countries, distinct choice ids and display text, and allow short rounds | Fair questions without invalid data |
| 2026-12-21 | Countries with 0 or several capitals are excluded from the capital quiz | Simplest safe rule (shortcut) |
| 2026-12-22 | Corrupt storage is backed up before reset; newer versions remain untouched, and storage failures switch to warned memory-only progress | Avoid overwriting unprotected data |
| 2026-12-21 | Used mledoze/countries directly instead of the REST Countries API (same data, works offline). Licence is ODbL, confirmed | Offline build and a verified licence |
| 2026-12-21 | Non-independent shapes (Greenland, Antarctica, etc.) are kept as inert background with `id: null` | Avoids holes in the map |
| 2026-12-21 | Country data, overrides and source notes are present; `lookalikes.json` is not built. Storage tests were added in Stage 5. | Keep this log aligned with actual files |
| 2026-12-21 | Stage 2 map uses static local data, supports one selected country, and leaves unmatched shapes inert | No network requests or data changes |
| 2026-12-21 | Stage 3 adds a 10-question click-the-country quiz with one attempt per question and in-memory scoring | Reuses the existing classified Leaflet map; quiz logic stays pure |
| 2026-12-22 | Stage 4 adds capital and flag quizzes to the shared quiz flow, with region-aware unique choices and no map-shape eligibility requirement | Keep scoring and navigation consistent while using the full country dataset |
| 2026-12-22 | Persist only a per-type best from finished ten-question rounds; summarize card boxes and due counts in a separate Progress view | Keep progress visible without adding a history view |
| 2026-12-22 | Stage 7 uses light/dark system themes through `prefers-color-scheme` without a toggle or saved preference, plus a persistent Explore/Quiz/Progress bar, stable map/info columns, centered quiz/progress cards, and responsive single-column layouts at 700px and below | Improve navigation and fit without changing core behavior or stored data |
| 2026-12-22 | Stage 7 acceptance includes both themes on every screen/state and switching themes while selected, mid-question, and after answering; recheck 375px layout and contrast | Catch theme-specific state, contrast and responsive regressions |
| 2026-12-22 | Fit world bounds with Leaflet `fitBounds`, `zoomSnap: 0.25` and `minZoom: 0`; observe map resizes and refit only when the user has not moved the map | Keep the full world visible without resetting user map movement |
| 2026-12-22 | Stage 8 does not add last-good auto-restore or corrupted-data download; no `lookalikes.json` is built | Keep final scope limited to README, flag failure feedback and review |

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
- Stage 3's click quiz remains available as the Click quiz type.

## Stage 4 results

- Capital eligibility: 193 of 194 countries; South Africa is excluded because its capital is null. Flag eligibility: 194 of 194, with each local asset verified to exist.
- All 29 countries without map shapes are included in the capital and flag pools. Each round draws up to 10 unique countries and presents four shuffled, uniquely displayed choices when the eligible pool permits.
- Capital questions show four capital names. Flag questions show the target's local flag and four country names. Both modes share one-answer scoring, skip feedback, next/finish, replay and exit behavior with the click quiz.
- Capital and flag quiz modes hide the map and info panel; exiting restores the map, clears selection and invalidates its size. Click quiz and Explore retain their map behavior.
- Verification: all 26 Vitest tests pass, `npm run build` succeeds, and browser checks covered correct/wrong/skip, finish, replay, exit, restored map size and Explore selection/deselection in all three modes.
- High scores and a progress view were not part of Stage 4; both were delivered in Stage 6.

## Stage 5 results

- Added pure Leitner card updates, Learn/Review selection and eligible per-type counts. Click cards use the 165 map-selectable countries; capital and flag cards use their existing full eligible pools.
- Added storage loading, validation, corrupt-data backup, read-only newer-version handling and warned memory-only fallback. Answers and skips persist immediately; ignored clicks and unanswered questions do not create cards.
- The picker reports refreshed new/due counts, and replay selects a fresh round from current card state.
- Verification: 39 Vitest tests pass and `npm run build` succeeds. Browser checks confirmed picker counts, disabled Review with no due cards, immediate save on answer/skip, updated Learn count after exiting early, due Review selection and disabled replay when no due cards remain.

## Stage 6 results

- Added pure per-type high-score qualification. Only finished ten-question rounds qualify; a first score of zero is retained and ties/lower scores do not replace a best.
- High-score entries are validated with cards during storage load; invalid known entries are dropped and included in the storage warning count, while unknown keys are preserved.
- The end screen shows the saved best and indicates a new best. The Progress view summarizes best, learned/eligible, due, and box 1-5 counts for each type.
- Verification at Stage 6: 44 Vitest tests passed and `npm run build` succeeded; browser checks confirmed progress recalculation and high-score behavior.

## Stage 7 results

- Implemented the OS-themed responsive shell, horizontally padded top navigation, always-present Explore info column, centered picker/progress/end screens, compact Click quiz strip, answer focus/marks, and per-type progress cards.
- Themes use system fonts and CSS variables for colors, spacing and radius, with no toggle, saved theme or animations.
- Added map bounds fitting, zoom snapping, resize observation and user movement tracking. Selection persists when opening the picker or Progress from Explore; leaving a quiz clears selection without recording a high score for an unfinished round.
- Stage 7 changes presentation only; core logic, country data, localStorage format, scheduling and scoring were not changed.
- Verification: all 44 Vitest tests pass and `npm run build` succeeds. Browser checks covered Explore at 1440x900, 1280x720, 768x900 and 375x812; map selection, deselection, hover, zoom and resize; Learn/Review for all quiz types; end/replay/exit, mid-round navigation, Progress and keyboard focus. Explore and Click quiz had no desktop page scroll; the Click strip kept its height when answered. The original `geolearn:v1` value (absent) was restored after browser checks.
- Theme acceptance: passed in light and dark across Explore, picker, all three quiz types (question, answered and end states), and Progress. In-place theme changes preserved selection and map zoom/pan; the matching map fill restyled correctly. The browser emulator did not emit media-query change events, so the theme-change event was dispatched after emulation to verify the app listener.
- Contrast checks passed: minimum text contrast 5.52:1, country-border contrast 3.44:1, and focus-ring contrast 7.34:1. The dark country-border shade was adjusted from `#8796a8` to `#a8b7c8` to meet the 3:1 border target.
- The 375px layout was rechecked with no horizontal scrolling. The original `geolearn:v1` value was restored after theme checks.

## Stage 8 results

- Added the README, including the Node.js requirements from installed package engines, commands, storage behavior, known limits, data sources, licences and required attribution.
- Quiz and info-panel flag import or render failures now show the requested messages; stale quiz failures are ignored.
- The error-handling review found that map startup assumes `ResizeObserver` and `matchMedia.addEventListener` are available; older browsers without them may fail initialization. This was reported, not changed. Last-good auto-restore and corrupted-data download were dropped; `lookalikes.json` is not built.
- Verification: 44 tests passed, the production build and `git diff --check` passed, and browser checks confirmed a loaded Flag question and selected-country flag. Forced import/render failures showed the requested messages; an earlier question's delayed failure was ignored. The initially absent `geolearn:v1` value was restored to absent.
- Stage 8 is implemented and awaiting approval.

## Plan changes from v1

- Stage estimates: 1 is now 45 min (was 30), 3 is 45 min (was 40), 4 is 55 min (was 40).
- Stage 5 delivered persistence and spaced repetition; Stage 6 delivered high scores and the progress view.
- Everything else is unchanged.

## Open risks

1. Kosovo, Taiwan, Palestine and Western Sahara are not quizzed, because the master list does not mark them independent. Change this only if you want it (it needs an override plus a master-list rule).
2. South Africa is excluded from the capital quiz because the dataset has no capital value.
3. 29 microstates have no shape at 110m detail, so they appear in capital and flag quizzes only.
4. No hand-picked lookalike flag list is built; there is no `lookalikes.json`.
