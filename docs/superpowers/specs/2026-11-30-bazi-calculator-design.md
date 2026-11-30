# BaZi Calculator — Design

## Context
Greenfield project in `c:\Users\User\Documents\projects\bazi-calculator` (empty, not yet a git repo).
Goal: a web-based BaZi (八字 / Four Pillars) calculator that is simple, minimalist and zen-like, but as complete as the established calculators, with clean, easy-to-read presentation.

Decisions made during brainstorming:
- **Scope:** full — pillars, hidden stems, Ten Gods, Five-Element balance, Luck + Annual pillars, interactions, symbolic stars, Na Yin, 12 life stages, Kong Wang, and plain-language interpretation.
- **Labels:** Chinese character first, with a small pinyin and English label underneath.
- **Time:** true solar time from the birthplace (longitude plus equation of time; historical timezones and DST through `Intl`).
- **Storage:** no backend. Chart data is encoded in the URL for sharing; recent charts go in localStorage.
- **Look:** rice paper and ink, with an optional dark "ink stone" mode.
- **Stack:** Vite + React + TypeScript, with `lunar-javascript` as the calendar core.

## Architecture
A pure static SPA. The data flows one way:

```
BirthInput ─► time/ (true solar time) ─► engine/ (pure functions) ─► Chart object ─► ui/ sections
```

```
src/
  time/        geocode.ts (city search), solarTime.ts (longitude + equation of time), tz.ts (Intl offsets)
  engine/      calendar.ts  – the only file that imports lunar-javascript; returns typed Pillars
               tables.ts    – stems, branches, elements, polarity, hidden stems, Na Yin, life stages
               tenGods.ts, elements.ts (weighted balance), strength.ts (Day Master strength + favourable elements)
               luck.ts      – Luck Pillars, start age, Annual/Monthly pillars
               interactions.ts – 六合/三合/三会/半合, 冲, 害, 刑, 破, 天干合/冲
               stars.ts     – 神煞 rule table (Nobleman 天乙, Peach Blossom 桃花, Travelling Horse 驿马, Academic 文昌, Canopy 华盖, Goat Blade 羊刃, Kong Wang 空亡, …)
               chart.ts     – buildChart(input): Chart  (composes everything above)
  content/     interpretation text as typed data (day masters, ten gods, stars, elements, interactions)
  ui/          components + sections
  assets/      SVG art
```

The engine has no React or DOM dependencies, so it can be unit-tested in isolation. `calendar.ts` is the only place the third-party library is used, so it could be swapped out later.

## Inputs (one calm form)
- Name (optional), gender (needed to determine Luck Pillar direction), date, and time with an "unknown time" option (the chart then shows 3 pillars and the hour-based items are hidden).
- Birthplace: city autocomplete over a bundled GeoNames `cities15000` subset (name, country, lat/lng, IANA tz), lazy-loaded as JSON.
- Advanced (collapsed): a Zi-hour convention toggle (day changes at 23:00 vs 00:00; default 23:00), and a true-solar-time on/off switch with the computed adjustment shown, e.g. "Clock 14:30 → Solar 13:52".

## Results page — sections, top to bottom
1. **Header:** an ensō brush circle, the name, birth data, and the solar-time note.
2. **Four Pillars:** columns ordered Hour · Day · Month · Year, read right to left in traditional style. Each column shows the Ten God of its stem, a large stem character, a large branch character, the hidden stems (with their Ten Gods), Na Yin, the life stage and its stars. The Day Master column is quietly highlighted. Characters are tinted with muted element colours.
3. **Five Elements:** a horizontal bar per element, plus a small generating/controlling cycle diagram (SVG), Day Master strength (strong/weak, with a score) and favourable/unfavourable elements.
4. **Interactions:** thin ink arcs drawn between the pillars involved, each labelled (e.g. 子午冲 Clash), with a list underneath.
5. **Symbolic stars:** small grouped tags under each pillar; tapping one shows its meaning.
6. **Luck Pillars:** a horizontal scrolling timeline of 10-year pillars with their ages and years; the current one is highlighted. Selecting a Luck Pillar shows its 10 Annual pillars, and selecting a year shows its 12 Monthly pillars.
7. **Reading:** plain-language interpretation of the Day Master, elemental balance and favourable elements, the dominant Ten Gods, notable stars and interactions, and the current luck period. Each block can be expanded or collapsed.
8. **Footer actions:** copy share link, save to recents, print/export (a print stylesheet; PDF through the browser).

A glossary drawer explains every term (Ten Gods, life stages and so on) with a short definition, keeping the main view uncluttered.

## Visual design
- Paper background (`#f4efe6`, with a subtle SVG-noise texture), ink text (`#1c1b19`), and a single vermilion accent for the seal and current-period highlights.
- Element colours, muted: Wood moss `#5f7a4a`, Fire vermilion `#b5523b`, Earth ochre `#a8844a`, Metal stone gray `#8a8a85`, Water indigo `#3d5a73`.
- Fonts: Noto Serif SC for CJK characters, and a quiet serif such as Cormorant or EB Garamond for Latin text. Generous whitespace, hairline dividers, no cards with heavy shadows.
- **Images (hand-made SVG, no stock photos):** the ensō circle, five element brush glyphs, a vermilion name seal (印章) generated from the user's initials, the paper texture, and the element-cycle diagram.
- Dark "ink stone" mode: charcoal background with rice-paper text, using the same accents.
- Mobile first: the pillars stay as 4 columns at phone width, and each section stacks.

## Interpretation content
- The content files are typed TS objects keyed by stem, Ten God, star, element and interaction type, so text stays separate from logic.
- The reading is assembled from rules (e.g. a "weak Wood Day Master in a Metal-heavy chart" phrasing) rather than written for every combination.
- Tone: neutral and reflective, without fatalistic predictions, plus a small disclaimer.

## User contribution points (learning mode)
- `engine/strength.ts` → `scoreDayMasterStrength()`: how to weight month command (月令), roots in branches, and support versus drain. Schools differ, so this is your call (5–10 lines).
- `content/` → tone and wording of the interpretation text.

## Build steps
1. Scaffold: `npm create vite@latest . -- --template react-ts`, `git init`, add `lunar-javascript`, Vitest and CSS Modules (no UI framework, to keep it light).
2. `engine/tables.ts` + `calendar.ts` + tests against known charts.
3. `time/` (geocoding data script, solar-time conversion) + tests.
4. Ten Gods, elements, strength, luck, interactions, stars + tests.
5. `chart.ts` composition, URL encode/decode, localStorage recents.
6. UI: input form → pillars → elements → interactions → stars → luck timeline → reading → glossary.
7. SVG assets, dark mode, print stylesheet, responsive pass.
8. Write the design doc to `docs/superpowers/specs/2026-11-30-bazi-calculator-design.md` and commit, then the writing-plans step.

## Verification
- `npm test` (Vitest): the pillars for a set of reference births are checked against published charts, including edge cases: births on a 立春 day, near a solar-term boundary, at 23:00–00:59 (Zi hour), in the southern hemisphere, and during historical DST (e.g. China in 1986–91 and Malaysia's 1982 timezone change).
- True solar time: compare results against a known equation-of-time table (within ±1 min).
- Luck start age: compare against `lunar-javascript`'s `Yun` output and one external calculator.
- Manual check: `npm run dev`, then use Playwright to enter several births, screenshot desktop and mobile in both light and dark mode, and confirm that share links reproduce the same chart.
- `npm run build` produces a static `dist/`, which can be deployed to any static host such as Vercel.
