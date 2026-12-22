# PROJECT_CONTEXT.md: Geo Learn design decisions

Status: Stages 1-7 are implemented; Stage 8 is implemented and awaiting approval.
Last updated: 2026-12-22

Personal, single-user geography learning app (countries, capitals, flags). Local use only. Simplicity beats features.

## 1. Stack (unchanged)

Vite + vanilla JavaScript (ES modules) + Leaflet + localStorage + Vitest. No backend.
Main trade-off: progress lives in browser localStorage (no sync, lost if browser data is cleared). Corrupt data is backed up, but is not automatically restored.
No map tiles are used. The map is country shapes only, so there is no tile provider or terms of service to worry about.

## 2. MVP scope (unchanged)

In: clickable world map, three quiz types, spaced repetition, local progress and high scores.
Out: regions, adaptive difficulty, leaderboards, accounts, cloud sync.

## 3. Quiz types

| Type | Prompt | Answer |
|---|---|---|
| `click` | "Find: {country}" | click a map shape (no options) |
| `capital` | "What is the capital of {country}?" | pick 1 of 4 capital names |
| `flag` | "Which country does this flag belong to?" | pick 1 of 4 country names |

A "card" is one `(type, countryId)` pair, for example `capital:BRA`. Each type keeps its own history. Knowing a flag says nothing about knowing the capital.

All three quiz modes use one round, scoring, answer, skip and navigation flow. Capital and flag quizzes use country ids for choices, with mode-specific display text.

## 4. Geographic data

### Sources and licences

Licences confirmed in Stage 1. Details, fetch date and attribution text are in `src/data/SOURCES.md` and `README.md`.

| Data | Source | Licence |
|---|---|---|
| Country shapes | Natural Earth 110m admin-0 | Public domain |
| Names, capitals, codes, regions | mledoze/countries (the dataset REST Countries is built on, used directly so no network is needed) | ODbL 1.0, confirmed from the LICENSE file. Attribution required. |
| Flag images | `flag-icons` npm package | MIT |
| Map library | Leaflet | BSD-2-Clause |

### Identifiers

- Canonical id is the ISO 3166-1 alpha-3 code (`cca3`).
- The mledoze/countries list is the master list, restricted to `independent: true` (194 countries). Kosovo, Taiwan, Palestine and Western Sahara are not marked independent there, so they are not quizzed. Shapes are attached to it, never the other way round.
- Stage 2 joins map features to country records by `feature.properties.id === country.id`. Only matching records with `hasShape: true` are selectable; unmatched shapes are inert grey background.

### Matching Natural Earth shapes to master countries (build script)

1. For each shape, try these codes in order: `ISO_A3`, `ISO_A3_EH`, `ADM0_A3`. Use the first one that is a real 3-letter code (not `-99`) and exists in the master list.
2. Cross-check: if the shape's `ISO_A2` or `ISO_A2_EH` is valid and differs from the matched `cca2`, record a conflict. Never accept it silently.
3. Two shapes matching one id is a conflict.
4. Shapes that match a known non-independent entry (Greenland, Antarctica and so on) are skipped as territories automatically. They are kept in `world.geo.json` with `id: null` and drawn as inert grey background so the map has no holes.
5. Unmatched shapes and conflicts go into `data-report.md`. The build fails until every one is resolved in `src/data/overrides.json`.
   - Entry format: `{ "shape": "<NE name>", "id": "<cca3>" | null, "reason": "..." }`. `null` means deliberately excluded.
   - Overrides apply only to shapes the script reported. Unused overrides produce a warning.
   - Result in Stage 1: 3 overrides (N. Cyprus, Somaliland, Kosovo, all `null`). 165 of 194 countries have a shape, 29 microstates do not.
6. Master countries with no shape are kept with `hasShape: false` (expected for microstates at 110m). They appear in capital and flag quizzes only.
7. Check the flag SVG exists in `flag-icons` for each `cca2`. If not, `hasFlag: false`.

### Generated files

- `src/data/countries.json`: `{ id, cca2, name, capital, region, hasShape, hasFlag }`
- `src/data/world.geo.json`: shapes with `properties: { id }` only (`id: null` for background shapes)
- `data-report.md`: matching results, exclusions, warnings

### Stage 2 map

- `src/core/mapState.js` contains pure country lookup, feature classification, selection state and country info view-model logic.
- `src/ui/map.js` renders the static GeoJSON with Leaflet. Only a feature joined to a country with `hasShape: true` can be selected; unmatched shapes stay grey and cannot change selection.
- `src/ui/infoPanel.js` shows the selected country's name, capital (`Unknown` when missing), and local flag when available.
- Selection is single-country: clicking it again or using `Deselect` clears it. Selecting another country replaces it.
- The map uses no tiles or data requests. Countries without shapes remain in the country data and are not drawn.

### Stage 3 country quiz

- Explore remains the default mode. The persistent top navigation opens Explore, the Learn/Review picker for Click, Capital and Flag, or Progress. `Exit quiz` returns to Explore and clears selection.
- Quiz state and round logic are pure functions in `src/core/quiz.js`; `src/ui/quizView.js` renders the prompt, feedback and controls.
- Each question accepts one selectable-country click or a skip. Unsupported shapes do not consume the attempt. Correct answers add 1 point; wrong answers and skips add 0.
- Answer feedback highlights the correct shape green and a wrong clicked shape red. Map names/tooltips are not shown during the quiz, and map clicks are ignored after answering.
- Per-type high scores are persisted for finished 10-question rounds. Short and exited rounds do not qualify; ties do not replace the saved best.

### Eligibility (missing data is excluded, never guessed)

- `country`: needs `hasShape`
- `capital`: needs a non-empty capital string. South Africa is currently excluded because its capital is null.
- `flag`: needs `hasFlag: true` and a matching local flag asset.

All 194 countries are considered for capital and flag eligibility, including the 29 without map shapes. Current eligible counts are 193 for capital and 194 for flag.

## 5. Quiz generation

- All of this is pure logic in `core/`, with an injectable `rng` so tests are deterministic.
- A round is up to 10 questions of one type, chosen by the Learn or Review study mode.
- Round assembly rejects duplicate cards, so each target country appears at most once.
- A capital or flag round draws up to 10 unique eligible countries. Each question has one correct choice and three distractors.
- Distractors prefer the correct country's region, then use other regions as needed. Choice ids and displayed text are unique; options are shuffled.
- Capital choice text is the capital name; flag choice text is the country name. Flag images use the same local assets as the info panel.
- The round is shorter when fewer than 10 eligible countries exist; choices use the available unique display texts if the pool is too small for four.

## 6. Spaced repetition (Leitner, per card)

State per card: `{ box: 1..5, due: "YYYY-MM-DD", seen, correct, last }`. Dates are local calendar dates. `today` is passed in so tests control time.

| Box | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Review gap (days) | 1 | 2 | 4 | 8 | 16 |

Rules:
1. **A card enters the system on its first answer.** An unseen card counts as box 1.
   - Correct: box 2, due in 2 days.
   - Wrong: box 1, due tomorrow.
2. **Later answers:** correct moves up one box (box 5 stays at 5). Wrong sends it to box 1. The new `due` is today plus the box gap.
3. **Two modes per quiz type:**
   - **Learn:** random unseen cards of that type, up to 10. If none remain, show "all learned" and point to Review.
   - **Review:** cards of that type with `due <= today`, oldest due first, up to 10. Never padded with new cards. If none are due, show "nothing due".
4. **Types are independent.** `capital:BRA` and `flag:BRA` have separate boxes and due dates.
5. The quiz picker shows, per type, how many are new and how many are due.
6. Overdue cards are simply due. No penalty for missed days.
7. Stored cards whose country or type is no longer eligible are ignored, not deleted.

## 7. Scoring

- The current country quiz awards 1 point per correct answer; a full round is scored out of 10.
- A best score is stored independently for `click`, `capital` and `flag` as `{ score: 0..10, date: "YYYY-MM-DD" }`.
- Only a finished round with exactly 10 questions qualifies. A first score of 0 is saved; an existing best changes only when a higher score is earned.
- The end screen shows the current best and marks a new best. The Progress panel summarizes each type's best and card distribution.

## 8. Persistence and recovery

Storage key `geolearn:v1` holds `{ version: 1, cards: {...}, highScores: {...} }`. Stages 5-6 store per-card Leitner state and per-type high scores without changing the version.

Load behaviour (`core/storage.js`, takes a storage-like object so tests can fake it):

1. **Missing key:** start fresh.
2. **Valid JSON, some invalid entries:** keep the valid ones, drop the bad ones, tell the user how many were dropped.
3. **Valid JSON, newer `version` than the app knows:** do not write to it; warn and run in memory-only mode.
4. **Corrupt JSON:**
   1. Copy the raw string to `geolearn:v1:corrupt-<timestamp>` before replacing it. Keep the 2 newest backups.
   2. Start fresh and show a warning. If the backup write fails, leave the corrupt original untouched and run in memory-only mode.
5. **localStorage unavailable or full:** run in memory-only mode with a visible warning that progress will not be saved.

Invalid card and known-type high-score entries are dropped individually and included in one warning count; syntactically valid cards for currently unknown types or countries and unknown high-score keys are retained. Last-good auto-restore and raw corrupted-data download were considered for Stage 8 and dropped.

## 9. Structure

```
geo-learn/
  index.html
  PROJECT_CONTEXT.md   PROGRESS.md   README.md
  scripts/build-data.js
  data-raw/                     (downloaded sources, committed so the build works offline)
  data-report.md                (generated)
  src/
    data/   (generated) countries.json, world.geo.json, overrides.json, SOURCES.md
    core/   mapState.js, quiz.js, leitner.js, scoring.js, storage.js
    ui/     map.js, infoPanel.js, quizView.js, progressView.js
    style.css
    main.js
  tests/    data.test.js, mapState.test.js, quiz.test.js, leitner.test.js, storage.test.js
```

## 10. Tests (Vitest)

- `data` (done in Stage 1): unique ids, shapes match `hasShape`, tricky countries matched, flag files exist.
- `quiz` (Stage 3): unique eligible questions, answer/skip handling, scoring, progression, finish and replay.
- `leitner`: first answer, promotion, reset, box 5 cap, due selection, per-type separation, date handling.
- `quiz`: unique eligible questions, unique choice ids and display text, one correct answer, ineligible countries excluded, and short rounds when data is thin.
- `storage`: missing, partial-invalid, corrupt, newer-version, unavailable, and full-storage cases using fake storage.
- `scoring`: qualification, best-score replacement, and per-type independence.

## 11. Stages

| # | Stage | Estimate |
|---|---|---|
| 1 | Scaffold, data build script, matching report, `SOURCES.md` | DONE |
| 2 | Interactive map with country info panel | DONE |
| 3 | Click-the-country quiz, round logic, tests and UI | DONE |
| 4 | Capital and flag multiple-choice quizzes on the shared engine | DONE |
| 5 | Persistence and spaced repetition | DONE |
| 6 | High scores and progress view | DONE |
| 7 | App-wide UI/UX refinement, including the Explore map clipping at the bottom | DONE |
| 8 | README, flag load-error feedback, error-handling review and final check | Implemented; awaiting approval. Last-good auto-restore and corrupted-data download dropped |

Each stage ends runnable, and I stop for approval before the next.

## 12. Stage 7 UI/UX refinement

- Light and dark themes follow `prefers-color-scheme`; there is no toggle and no theme value is saved. System fonts and CSS variables on `:root` define every UI and map color, with a matching dark override. Panels and top bar use the panel surface color; no pure-white or pure-black surfaces are used.
- Theme changes restyle Leaflet shapes from the CSS variables without recreating the map or changing its selection, quiz feedback, zoom or pan. Map correct/wrong shapes use the selected-border color at weight 2. The dark country-border shade is adjusted from `#8796a8` to `#a8b7c8` to meet the 3:1 border-contrast target against hover land.
- No UI or map animations.
- A slim top bar keeps Geo Learn, Explore, Quiz and Progress available. Its title and navigation buttons align within consistent horizontal padding on desktop and narrow screens. The active view is exposed with `aria-current`; storage warnings remain below the bar.
- Explore always reserves the country-info column and shows a selection prompt when empty. Quiz picker, Progress and end screens hide the map; the Click question strip sits above the map and has no side column.
- Entering Quiz or Progress from Explore preserves the current selection. Leaving a live or finished quiz through navigation behaves like Exit quiz: it clears the selection and does not record an unfinished high score. Answered cards remain saved.
- The desktop shell uses the viewport height and gives the map the remaining space, with a 320px minimum. At widths of 700px or less, navigation and content wrap into one column and the map remains at least 320px tall.
- Leaflet fits bounds near latitude -58 to 84 and longitude -180 to 180, uses `zoomSnap: 0.25` and permits zooming out to 0. A `ResizeObserver` invalidates the map and only refits after a size change if the user has not panned or zoomed since the last fit. It refits when returning to Explore from a quiz and when a Click round starts, not between questions.
- Quiz cards label type and Learn/Review mode. Multiple-choice feedback marks the correct and incorrect choices; Progress uses per-type cards with a CSS progress bar and labeled Leitner counts.
- Stage 7 changes presentation only; `src/core/`, data, storage format, scheduling and scoring remain unchanged.
- Stage 7 acceptance includes testing both OS themes on every screen and state, changing theme while a country is selected, during a question and after an answer, checking text/border/focus contrast, and rechecking the 375px layout.
- Verification: all 44 tests and the production build pass. Browser checks covered 1440x900, 1280x720, 768x900 and 375x812, the requested quiz/navigation flows, map interactions and keyboard focus. Both themes were checked across screens and states, including in-place theme changes with selection, during a question, after an answer, and after map zoom/pan. Measured minimum contrast was 5.52:1 for text, 3.44:1 for map borders and 7.34:1 for focus rings. Storage was restored after testing.

## 13. Stage 8 final

- Added the README, including the installed Node.js engine requirements, commands, storage behavior, known limits, data sources, licences and required attribution.
- Flag import and image-render failures now produce visible messages in the quiz and country info panel; stale quiz-image failures are ignored.
- The error-handling review noted that map startup assumes `ResizeObserver` and `matchMedia.addEventListener`; compatibility handling was not added.
- Last-good auto-restore and corrupted-data download are dropped. No `lookalikes.json` file is built.
- Verification: 44 tests passed, the production build and `git diff --check` passed; browser checks covered normal flags, forced import/render failures and stale failures. The initially absent `geolearn:v1` value was restored to absent.
- Stage 8 is implemented and awaiting approval.

## 14. Skills

- ponytail (full) and i-have-adhd: active throughout.
- ui-ux-pro-max: Stage 4 interface work.
- graphify: after the first code exists, if useful.
- icm-architect: inspected and judged not applicable (agent workspaces, not app code).
- pixelcore: not needed.
- RTK Develop: not available in this environment.
