# Carry-over from Plan 1 (engine) to Plan 2 (UI)

Items raised in the Plan 1 reviews that belong to the UI or were deferred.

## City picker
- **Search in Chinese characters.** Searching 北京 currently returns nothing. In `scripts/build-cities.mjs`, keep the Han-script entries from GeoNames `alternatenames` (column 3, filtered with `/\p{Script=Han}/u`) as an extra column. Match queries against them in `searchCities`. This needs a re-run of `npm run build:cities`, which is slow (~8 min).
- **Letters that NFD does not decompose** (`ł`, `ø`, `đ`, …): also match against `normalize(name)`, not only the ascii name.
- **Performance:** precompute the normalized keys once per `rows` array, e.g. in a `WeakMap<CityRow[], string[]>`, and debounce input by about 150 ms. A search is ~5 ms on desktop and may be 20–40 ms on low-end phones.
- **Telling same-named cities apart:** add admin1 (column 10) so "Springfield, IL" and "Springfield, MO" can be distinguished.

## Required attribution
- Footer: "City data © GeoNames (CC BY 4.0)", linking to https://www.geonames.org.

## Warnings the UI must surface
- `chart.clockKind === 'ambiguous'`: "This clock time happened twice (daylight saving ended). The earlier one was used." Offer a toggle to use the later one; this needs an engine option.
- `chart.clockKind === 'gap'`: "This clock time didn't exist (daylight saving began)."
- `|chart.solarDeltaMinutes| > 180`: "Timezone and location look inconsistent." This usually means a hand-edited share link.
- `chart.strength.extreme`: a caveat that the chart may be a "follow" chart (从格), where the usual favourable-element advice can invert.
- A general disclaimer under the strength and favourable-element section: these are heuristics, and schools differ.

## Display rules
- The day pillar's `stemTenGod` is `null`; label it "日主 · Day Master".
- When `chart.timeKnown === false`, hide the birth time, solar time and solar delta, and show "Hour unknown" in place of the hour pillar.
- Luck timeline header: use `chart.luck.phase`.
  - `'before'`: "Luck begins at age X (date)".
  - `'during'`: highlight `currentIndex`.
  - `'after'`: "Past the 10 charted luck periods".
- Interactions arrive sorted strongest first (`INTERACTION_RANK`). The UI may dim a 六合 or 半合 whose branches are inside a 三会 or 三合 that is also present.
- `StarHit.pillar` says which column the star belongs under.

## Share links
- `decodeInput` already strips control and bidi characters and truncates the name to 80 and the place to 120. React escapes everything else, so render as text and never as HTML.
