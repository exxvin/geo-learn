# PROJECT_CONTEXT.md: Geo Learn design decisions

Status: plan v2 approved. Stages 1, 2 and the Stage 3 country-identification quiz are complete.
Last updated: 2026-12-21

Personal, single-user geography learning app (countries, capitals, flags). Local use only. Simplicity beats features.

## 1. Stack (unchanged)

Vite + vanilla JavaScript (ES modules) + Leaflet + localStorage + Vitest. No backend.
Main trade-off: progress lives in browser localStorage (no sync, lost if browser data is cleared). See section 8 for how we protect against loss.
No map tiles are used. The map is country shapes only, so there is no tile provider or terms of service to worry about.

## 2. MVP scope (unchanged)

In: clickable world map, three quiz types, spaced repetition, local progress and high scores.
Out: regions, adaptive difficulty, leaderboards, accounts, cloud sync.

## 3. Quiz types

| Type | Prompt | Answer |
|---|---|---|
| `country` | "Click {country} on the map" | click a shape (no options) |
| `capital` | "What is the capital of {country}?" | pick 1 of 4 capital names |
| `flag` | "Which flag belongs to {country}?" | pick 1 of 4 flags |

A "card" is one `(type, countryId)` pair, for example `capital:BRA`. Each type keeps its own history. Knowing a flag says nothing about knowing the capital.

The current quiz UI implements the country-identification type only. Capital and flag quizzes remain planned.

## 4. Geographic data

### Sources and licences

Licences confirmed in Stage 1. Details, fetch date and attribution text are in `src/data/SOURCES.md` (also summarised in the README in Stage 5).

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
- `src/data/lookalikes.json`: small, hand-edited list of near-identical flags (see section 5)
- `data-report.md`: matching results, exclusions, warnings

### Stage 2 map

- `src/core/mapState.js` contains pure country lookup, feature classification, selection state and country info view-model logic.
- `src/ui/map.js` renders the static GeoJSON with Leaflet. Only a feature joined to a country with `hasShape: true` can be selected; unmatched shapes stay grey and cannot change selection.
- `src/ui/infoPanel.js` shows the selected country's name, capital (`Unknown` when missing), and local flag when available.
- Selection is single-country: clicking it again or using `Deselect` clears it. Selecting another country replaces it.
- The map uses no tiles or data requests. Countries without shapes remain in the country data and are not drawn.

### Stage 3 country quiz

- Explore remains the default mode. `Start quiz` starts a random round of 10 unique selectable countries; `Exit quiz` returns to Explore and clears selection.
- Quiz state and round logic are pure functions in `src/core/quiz.js`; `src/ui/quizView.js` renders the prompt, feedback and controls.
- Each question accepts one selectable-country click or a skip. Unsupported shapes do not consume the attempt. Correct answers add 1 point; wrong answers and skips add 0.
- Answer feedback highlights the correct shape green and a wrong clicked shape red. Map names/tooltips are not shown during the quiz, and map clicks are ignored after answering.
- Scores are in-memory for the round only. There is no persistence, spaced repetition, high score, or capital/flag quiz UI yet.

### Eligibility (missing data is excluded, never guessed)

- `country`: needs `hasShape`
- `capital`: needs exactly one capital. Countries with 0 or several capitals are excluded and listed in the report (currently only South Africa). `shortcut: multi-capital countries are skipped, revisit if wanted.`
- `flag`: needs `hasFlag`

## 5. Quiz generation

- All of this is pure logic in `core/`, with an injectable `rng` so tests are deterministic.
- A round is 10 questions of one type, chosen by the mode (section 6).
- Round assembly rejects duplicate cards, so each target country appears at most once.
- Options (`capital` and `flag`): 1 correct plus 3 distractors.
  - Distractors come from eligible countries of the same type, preferring the same region and falling back to any region.
  - Distractors must be distinct from the target and from each other by displayed text (capital name) or by id (flag).
  - Flag distractors must not be listed as a lookalike of the target in `lookalikes.json`. Starter pairs: IDN/MCO, ROU/TCD, IRL/CIV, NLD/LUX.
  - The correct answer appears exactly once.
  - If fewer than 3 valid distractors exist, the question is skipped and the next card is drawn.
- If not enough valid cards remain, the round is shorter, never padded with invalid questions.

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
5. The home screen shows, per type, how many are new and how many are due.
6. Overdue cards are simply due. No penalty for missed days.
7. Stored cards whose country or type is no longer eligible are ignored, not deleted.

## 7. Scoring

- The current country quiz awards 1 point per correct answer; a full round is scored out of 10.
- Scores are not persisted and there are no high scores yet.
- Planned for later quiz types: best round per type, with only full 10-question rounds qualifying.

## 8. Persistence and recovery

Storage key `geolearn:v1` holds `{ version: 1, cards: {...}, highScores: {...} }`.

Load behaviour (`core/storage.js`, takes a storage-like object so tests can fake it):

1. **Missing key:** start fresh.
2. **Valid JSON, some invalid entries:** keep the valid ones, drop the bad ones, tell the user how many were dropped.
3. **Valid JSON, newer `version` than the app knows:** do not touch it. Back it up, warn, run read-only.
4. **Corrupt JSON:**
   1. Copy the raw string to `geolearn:v1:corrupt-<timestamp>` before anything else. Keep the 2 most recent.
   2. Try `geolearn:v1:lastgood`. This is a copy of the raw data written after each successful load.
   3. If that works, restore it and tell the user up to one session of progress may be missing.
   4. If it fails, start fresh and show a persistent message saying progress could not be recovered. The message includes a button to download the raw corrupted text. Nothing is silently discarded.
5. **localStorage unavailable or full:** run in memory-only mode with a visible warning that progress will not be saved.

## 9. Structure

```
geo-learn/
  index.html
  PROJECT_CONTEXT.md   PROGRESS.md   README.md
  scripts/build-data.js
  data-raw/                     (downloaded sources, committed so the build works offline)
  data-report.md                (generated)
  src/
    data/   (generated) countries.json, world.geo.json, overrides.json, lookalikes.json, SOURCES.md
    core/   mapState.js, countries.js (load + eligibility), quiz.js, leitner.js, scoring.js, storage.js
    ui/     map.js, infoPanel.js, quizView.js, progressView.js
    style.css
    main.js
  tests/    leitner, quiz, scoring, storage
```

## 10. Tests (Vitest)

- `data` (done in Stage 1): unique ids, shapes match `hasShape`, tricky countries matched, flag files exist.
- `quiz` (Stage 3): unique eligible questions, answer/skip handling, scoring, progression, finish and replay.
- `leitner`: first answer, promotion, reset, box 5 cap, due selection, per-type separation, date handling.
- `quiz`: no duplicate cards in a round, options unique, correct answer exactly once, lookalike exclusion, ineligible countries excluded, short round when data is thin.
- `scoring`: points, high-score rules.
- `storage`: each load case in section 8 using a fake storage.

## 11. Stages

| # | Stage | Estimate |
|---|---|---|
| 1 | Scaffold, data build script, matching report, `SOURCES.md` | DONE |
| 2 | Interactive map with country info panel | DONE |
| 3 | Country-identification quiz, round logic, tests and UI | DONE |
| 4 | Leitner modes, storage with recovery, tests, progress screen, styling | ~55 min |
| 5 | README, error handling pass, final check | ~15 min |

Each stage ends runnable, and I stop for approval before the next.

## 12. Skills

- ponytail (full) and i-have-adhd: active throughout.
- ui-ux-pro-max: Stage 4 interface work.
- graphify: after the first code exists, if useful.
- icm-architect: inspected and judged not applicable (agent workspaces, not app code).
- pixelcore: not needed.
- RTK Develop: not available in this environment.
