# BaZi Engine (Plan 1 of 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A fully tested, UI-free TypeScript engine that turns birth data (date, time, place, gender) into a complete BaZi chart object. The chart covers the pillars, hidden stems, Ten Gods, Na Yin, life stages, element balance, Day Master strength, Luck/Annual/Monthly pillars, interactions and symbolic stars, plus share-URL encoding and city search.

**Architecture:** Data flows one way: `BirthInput → time/ (timezone + true solar time) → engine/calendar (lunar-javascript) → pure rule modules → buildChart() → Chart`. Only `src/engine/calendar.ts` imports `lunar-javascript`; every other module is a pure function over our own typed tables. **Two time frames:** year and month pillars come from the birth instant expressed in Beijing time, because lunar-javascript's solar-term table is in UTC+8 and this keeps the comparison correct for births anywhere. Day and hour pillars come from local true solar time.

**Tech Stack:** Vite + React + TypeScript (scaffold only; UI is Plan 2), `lunar-javascript@1.7.8`, Vitest, `fflate` (build-time unzip for the GeoNames data).

**Follow-up plans (not in scope here):** Plan 2 is the UI (form, pillar view, element chart, interaction arcs, luck timeline, SVG art, dark mode, print). Plan 3 is the interpretation content and glossary.

**Conventions for every task:**
- Tests are colocated: `src/**/x.test.ts`, and use `import { describe, it, expect } from 'vitest'`.
- Use `import type` for type-only imports (the template enables `verbatimModuleSyntax`). Don't use `enum` (the template enables `erasableSyntaxOnly`).
- End every commit message with the line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Don't put `-n` anywhere in a command that also runs `git commit`: a hook mistakes it for `--no-verify`. Run `git commit` as its own command.

---

## File Structure

| File | Responsibility |
|---|---|
| `src/types/lunar-javascript.d.ts` | Minimal typings for the parts of lunar-javascript we use |
| `src/engine/types.ts` | Core types + char constants (Stem, Branch, Element, Pillar, WallTime…) |
| `src/engine/tables.ts` | Static BaZi tables: stem/branch info, hidden stems, Na Yin, element cycles, 60-cycle math, void branches |
| `src/time/tz.ts` | Wall-time ⇄ UTC conversion via `Intl` (historical offsets and DST) |
| `src/time/solarTime.ts` | Equation of time + true solar time |
| `src/engine/calendar.ts` | **Only** lunar-javascript consumer: natal pillars + raw luck data |
| `src/engine/tenGods.ts` | Ten God relation between Day Master and any stem |
| `src/engine/lifeStages.ts` | 12 life stages (长生…养) |
| `src/engine/elements.ts` | Weighted Five-Element tally |
| `src/engine/strength.ts` | Day Master strength score + favourable elements (**user contribution**) |
| `src/engine/luck.ts` | Luck Pillars (enriched), Annual + Monthly pillars, current period |
| `src/engine/interactions.ts` | Stem and branch combinations, clashes, harms, punishments, destructions |
| `src/engine/stars.ts` | Symbolic stars (神煞) |
| `src/engine/chart.ts` | `buildChart(input)`: composes everything into `Chart` |
| `src/share/url.ts` | Encode/decode `BirthInput` ⇄ URL query string |
| `src/time/geocode.ts` | City search over the bundled GeoNames data |
| `scripts/build-cities.mjs` | Downloads GeoNames cities15000 and writes `public/cities.json` |

---

### Task 1: Scaffold the project

**Files:**
- Create: Vite react-ts project at the repo root (`package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`, `src/App.tsx`)
- Create: `src/types/lunar-javascript.d.ts`

- [ ] **Step 1: Scaffold into a temp folder and move the files up** (the repo root already contains `docs/` and `.git`)

```bash
cd c:/Users/User/Documents/projects/bazi-calculator
npm create vite@latest scaffold -- --template react-ts
```
If it asks whether to install and start now, answer **No**. Then:
```bash
cp -r scaffold/. . && rm -rf scaffold
npm install
npm install lunar-javascript@1.7.8
npm install -D vitest fflate
```

- [ ] **Step 2: Remove the template demo files and add a placeholder App**

```bash
rm -f src/App.css src/assets/react.svg public/vite.svg
```

`src/App.tsx`:
```tsx
export default function App() {
  return (
    <main>
      <h1>八字</h1>
    </main>
  );
}
```

`src/index.css`:
```css
body {
  margin: 0;
  background: #f4efe6;
  color: #1c1b19;
  font-family: Georgia, serif;
}
```

In `index.html`, replace the `<link rel="icon" …vite.svg…>` line with nothing, and set `<title>BaZi · 八字</title>`.

- [ ] **Step 3: Add the test script.** In `package.json` → `"scripts"`, add `"test": "vitest run"`.

- [ ] **Step 4: Add the lunar-javascript typings**

`src/types/lunar-javascript.d.ts`:
```ts
declare module 'lunar-javascript' {
  export interface DaYun {
    getIndex(): number;
    getGanZhi(): string;
    getStartYear(): number;
    getEndYear(): number;
  }
  export interface Yun {
    isForward(): boolean;
    getStartYear(): number;
    getStartMonth(): number;
    getStartDay(): number;
    getDaYun(n?: number): DaYun[];
  }
  export interface EightChar {
    getYear(): string;
    getMonth(): string;
    getDay(): string;
    getTime(): string;
    /** 1 = day changes at 23:00, 2 = day changes at 00:00 (library default) */
    setSect(sect: 1 | 2): void;
    /** gender: 1 = male, 0 = female */
    getYun(gender: 0 | 1, sect?: 1 | 2): Yun;
  }
  export interface Lunar {
    getEightChar(): EightChar;
  }
  export interface SolarDate {
    getLunar(): Lunar;
  }
  export const Solar: {
    fromYmdHms(y: number, m: number, d: number, h: number, mi: number, s: number): SolarDate;
  };
}
```

- [ ] **Step 5: Verify the build and the test runner**

Run: `npm run build`
Expected: completes with no TypeScript errors.
Run: `npx vitest run --passWithNoTests`
Expected: exits 0.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite React TS app with vitest and lunar-javascript"
```

---

### Task 2: Core types and static tables

**Files:**
- Create: `src/engine/types.ts`, `src/engine/tables.ts`
- Test: `src/engine/tables.test.ts`

- [ ] **Step 1: Write the types**

`src/engine/types.ts`:
```ts
export const STEM_CHARS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const BRANCH_CHARS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

export type Stem = (typeof STEM_CHARS)[number];
export type Branch = (typeof BRANCH_CHARS)[number];

export type Element = 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export const ELEMENTS: readonly Element[] = ['wood', 'fire', 'earth', 'metal', 'water'];

export type Polarity = 'yang' | 'yin';
export type Gender = 'male' | 'female';

export interface Pillar {
  stem: Stem;
  branch: Branch;
}

export type PillarKey = 'year' | 'month' | 'day' | 'hour';

export interface NatalPillars {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  /** null when the birth time is unknown */
  hour: Pillar | null;
}

/** A calendar date + clock time with no timezone attached. */
export interface WallTime {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number; // 0-23
  minute: number;
}
```

- [ ] **Step 2: Write the failing test**

`src/engine/tables.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import {
  parsePillar, pillarText, sixtyIndex, pillarAt, naYin, hiddenStems,
  stemInfo, branchInfo, voidBranches, pillarEntries,
} from './tables';

describe('tables', () => {
  it('parses and prints pillars', () => {
    expect(parsePillar('庚午')).toEqual({ stem: '庚', branch: '午' });
    expect(pillarText({ stem: '甲', branch: '子' })).toBe('甲子');
    expect(() => parsePillar('xy')).toThrow();
  });

  it('maps pillars to and from the 60-cycle', () => {
    expect(sixtyIndex(parsePillar('甲子'))).toBe(0);
    expect(sixtyIndex(parsePillar('庚午'))).toBe(6);
    expect(sixtyIndex(parsePillar('癸亥'))).toBe(59);
    expect(pillarText(pillarAt(36))).toBe('庚子');
    expect(pillarText(pillarAt(-1))).toBe('癸亥');
    expect(() => sixtyIndex({ stem: '甲', branch: '丑' })).toThrow();
  });

  it('looks up Na Yin', () => {
    expect(naYin(parsePillar('庚午')).zh).toBe('路旁土');
    expect(naYin(parsePillar('甲子')).zh).toBe('海中金');
    expect(naYin(parsePillar('癸亥')).element).toBe('water');
  });

  it('lists hidden stems with weights, main qi first', () => {
    expect(hiddenStems('巳')).toEqual([
      { stem: '丙', weight: 0.6 }, { stem: '戊', weight: 0.3 }, { stem: '庚', weight: 0.1 },
    ]);
    expect(hiddenStems('午')).toEqual([{ stem: '丁', weight: 0.7 }, { stem: '己', weight: 0.3 }]);
    expect(hiddenStems('子')).toEqual([{ stem: '癸', weight: 1 }]);
  });

  it('describes stems and branches', () => {
    expect(stemInfo('甲')).toMatchObject({ pinyin: 'Jiǎ', element: 'wood', polarity: 'yang' });
    expect(branchInfo('午')).toMatchObject({ animal: 'Horse', element: 'fire' });
  });

  it('finds the void (空亡) branches of a day pillar', () => {
    expect(voidBranches(parsePillar('庚辰'))).toEqual(['申', '酉']);
    expect(voidBranches(parsePillar('甲子'))).toEqual(['戌', '亥']);
  });

  it('lists present pillars in year→hour order', () => {
    const p = parsePillar('甲子');
    expect(pillarEntries({ year: p, month: p, day: p, hour: null }).map(([k]) => k))
      .toEqual(['year', 'month', 'day']);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npx vitest run src/engine/tables.test.ts`
Expected: FAIL, "Failed to resolve import ./tables".

- [ ] **Step 4: Implement**

`src/engine/tables.ts`:
```ts
import { BRANCH_CHARS, STEM_CHARS } from './types';
import type { Branch, Element, NatalPillars, Pillar, PillarKey, Polarity, Stem } from './types';

export interface StemInfo { char: Stem; pinyin: string; element: Element; polarity: Polarity }
export interface BranchInfo { char: Branch; pinyin: string; animal: string; element: Element; polarity: Polarity }
export interface NaYin { zh: string; en: string; element: Element }
export interface HiddenStem { stem: Stem; weight: number }

export const STEMS: readonly StemInfo[] = [
  { char: '甲', pinyin: 'Jiǎ', element: 'wood', polarity: 'yang' },
  { char: '乙', pinyin: 'Yǐ', element: 'wood', polarity: 'yin' },
  { char: '丙', pinyin: 'Bǐng', element: 'fire', polarity: 'yang' },
  { char: '丁', pinyin: 'Dīng', element: 'fire', polarity: 'yin' },
  { char: '戊', pinyin: 'Wù', element: 'earth', polarity: 'yang' },
  { char: '己', pinyin: 'Jǐ', element: 'earth', polarity: 'yin' },
  { char: '庚', pinyin: 'Gēng', element: 'metal', polarity: 'yang' },
  { char: '辛', pinyin: 'Xīn', element: 'metal', polarity: 'yin' },
  { char: '壬', pinyin: 'Rén', element: 'water', polarity: 'yang' },
  { char: '癸', pinyin: 'Guǐ', element: 'water', polarity: 'yin' },
];

export const BRANCHES: readonly BranchInfo[] = [
  { char: '子', pinyin: 'Zǐ', animal: 'Rat', element: 'water', polarity: 'yang' },
  { char: '丑', pinyin: 'Chǒu', animal: 'Ox', element: 'earth', polarity: 'yin' },
  { char: '寅', pinyin: 'Yín', animal: 'Tiger', element: 'wood', polarity: 'yang' },
  { char: '卯', pinyin: 'Mǎo', animal: 'Rabbit', element: 'wood', polarity: 'yin' },
  { char: '辰', pinyin: 'Chén', animal: 'Dragon', element: 'earth', polarity: 'yang' },
  { char: '巳', pinyin: 'Sì', animal: 'Snake', element: 'fire', polarity: 'yin' },
  { char: '午', pinyin: 'Wǔ', animal: 'Horse', element: 'fire', polarity: 'yang' },
  { char: '未', pinyin: 'Wèi', animal: 'Goat', element: 'earth', polarity: 'yin' },
  { char: '申', pinyin: 'Shēn', animal: 'Monkey', element: 'metal', polarity: 'yang' },
  { char: '酉', pinyin: 'Yǒu', animal: 'Rooster', element: 'metal', polarity: 'yin' },
  { char: '戌', pinyin: 'Xū', animal: 'Dog', element: 'earth', polarity: 'yang' },
  { char: '亥', pinyin: 'Hài', animal: 'Pig', element: 'water', polarity: 'yin' },
];

/** Hidden stems (藏干), main qi first. */
const HIDDEN: Record<Branch, Stem[]> = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'],
  辰: ['戊', '乙', '癸'], 巳: ['丙', '戊', '庚'], 午: ['丁', '己'], 未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
};
const HIDDEN_WEIGHTS: Record<number, number[]> = { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.3, 0.1] };

/** Na Yin (纳音), one entry per pair of the 60-cycle. */
const NA_YIN: readonly NaYin[] = [
  { zh: '海中金', en: 'Sea Metal', element: 'metal' },
  { zh: '炉中火', en: 'Furnace Fire', element: 'fire' },
  { zh: '大林木', en: 'Forest Wood', element: 'wood' },
  { zh: '路旁土', en: 'Roadside Earth', element: 'earth' },
  { zh: '剑锋金', en: 'Sword Metal', element: 'metal' },
  { zh: '山头火', en: 'Mountain Fire', element: 'fire' },
  { zh: '涧下水', en: 'Stream Water', element: 'water' },
  { zh: '城头土', en: 'City Wall Earth', element: 'earth' },
  { zh: '白蜡金', en: 'Wax Metal', element: 'metal' },
  { zh: '杨柳木', en: 'Willow Wood', element: 'wood' },
  { zh: '泉中水', en: 'Spring Water', element: 'water' },
  { zh: '屋上土', en: 'Roof Earth', element: 'earth' },
  { zh: '霹雳火', en: 'Thunder Fire', element: 'fire' },
  { zh: '松柏木', en: 'Pine Wood', element: 'wood' },
  { zh: '长流水', en: 'River Water', element: 'water' },
  { zh: '沙中金', en: 'Sand Metal', element: 'metal' },
  { zh: '山下火', en: 'Foothill Fire', element: 'fire' },
  { zh: '平地木', en: 'Plain Wood', element: 'wood' },
  { zh: '壁上土', en: 'Wall Earth', element: 'earth' },
  { zh: '金箔金', en: 'Gold Leaf Metal', element: 'metal' },
  { zh: '覆灯火', en: 'Lamp Fire', element: 'fire' },
  { zh: '天河水', en: 'Heavenly River Water', element: 'water' },
  { zh: '大驿土', en: 'Highway Earth', element: 'earth' },
  { zh: '钗钏金', en: 'Jewellery Metal', element: 'metal' },
  { zh: '桑柘木', en: 'Mulberry Wood', element: 'wood' },
  { zh: '大溪水', en: 'Creek Water', element: 'water' },
  { zh: '沙中土', en: 'Sand Earth', element: 'earth' },
  { zh: '天上火', en: 'Sky Fire', element: 'fire' },
  { zh: '石榴木', en: 'Pomegranate Wood', element: 'wood' },
  { zh: '大海水', en: 'Ocean Water', element: 'water' },
];

/** wood → fire → earth → metal → water → wood */
export const GENERATES: Record<Element, Element> = {
  wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood',
};
/** wood ⊣ earth ⊣ water ⊣ fire ⊣ metal ⊣ wood */
export const CONTROLS: Record<Element, Element> = {
  wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood',
};

const mod = (n: number, m: number) => ((n % m) + m) % m;

export const stemIndex = (s: Stem): number => STEM_CHARS.indexOf(s);
export const branchIndex = (b: Branch): number => BRANCH_CHARS.indexOf(b);
export const stemAt = (i: number): Stem => STEM_CHARS[mod(i, 10)];
export const branchAt = (i: number): Branch => BRANCH_CHARS[mod(i, 12)];
export const stemInfo = (s: Stem): StemInfo => STEMS[stemIndex(s)];
export const branchInfo = (b: Branch): BranchInfo => BRANCHES[branchIndex(b)];

export function parsePillar(gz: string): Pillar {
  const [s, b] = [...gz];
  if (!STEM_CHARS.includes(s as Stem) || !BRANCH_CHARS.includes(b as Branch)) {
    throw new Error(`Invalid pillar: ${gz}`);
  }
  return { stem: s as Stem, branch: b as Branch };
}

export const pillarText = (p: Pillar): string => p.stem + p.branch;

export function sixtyIndex(p: Pillar): number {
  const s = stemIndex(p.stem);
  const b = branchIndex(p.branch);
  for (let i = s; i < 60; i += 10) if (i % 12 === b) return i;
  throw new Error(`Invalid stem/branch pair: ${pillarText(p)}`);
}

export const pillarAt = (i: number): Pillar => ({ stem: stemAt(i), branch: branchAt(i) });

export function hiddenStems(b: Branch): HiddenStem[] {
  const stems = HIDDEN[b];
  const weights = HIDDEN_WEIGHTS[stems.length];
  return stems.map((stem, i) => ({ stem, weight: weights[i] }));
}

export const naYin = (p: Pillar): NaYin => NA_YIN[Math.floor(sixtyIndex(p) / 2)];

/** The two branches left out of the day pillar's ten-day cycle (旬空). */
export function voidBranches(day: Pillar): [Branch, Branch] {
  const i = sixtyIndex(day);
  const xunStart = i - (i % 10);
  return [branchAt(xunStart + 10), branchAt(xunStart + 11)];
}

/** Present pillars in year → month → day → hour order. */
export function pillarEntries(p: NatalPillars): [PillarKey, Pillar][] {
  const all: [PillarKey, Pillar | null][] = [['year', p.year], ['month', p.month], ['day', p.day], ['hour', p.hour]];
  return all.filter((e): e is [PillarKey, Pillar] => e[1] !== null);
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run src/engine/tables.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 6: Commit**

```bash
git add src/engine
git commit -m "feat(engine): core types and BaZi lookup tables"
```

---

### Task 3: Timezone conversion and true solar time

**Files:**
- Create: `src/time/tz.ts`, `src/time/solarTime.ts`
- Test: `src/time/tz.test.ts`, `src/time/solarTime.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/time/tz.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { tzOffsetMinutes, wallTimeToUtc, utcToWall } from './tz';

describe('tz', () => {
  it('knows historical offsets', () => {
    // China observed DST 1986-1991 → UTC+9 in May 1990
    expect(tzOffsetMinutes(Date.UTC(1990, 4, 15, 5, 30), 'Asia/Shanghai')).toBe(540);
    // Malaysia was UTC+7:30 before 1982
    expect(tzOffsetMinutes(Date.UTC(1980, 0, 1), 'Asia/Kuala_Lumpur')).toBe(450);
    expect(tzOffsetMinutes(Date.UTC(1990, 0, 1), 'Asia/Kuala_Lumpur')).toBe(480);
  });

  it('converts wall time to UTC', () => {
    const utc = wallTimeToUtc({ year: 1990, month: 5, day: 15, hour: 14, minute: 30 }, 'Asia/Shanghai');
    expect(new Date(utc).toISOString()).toBe('1990-05-15T05:30:00.000Z');
    const ny = wallTimeToUtc({ year: 2024, month: 2, day: 4, hour: 4, minute: 0 }, 'America/New_York');
    expect(new Date(ny).toISOString()).toBe('2024-02-04T09:00:00.000Z');
  });

  it('converts UTC to wall time at a fixed offset', () => {
    expect(utcToWall(Date.UTC(2024, 1, 4, 20, 15), 480))
      .toEqual({ year: 2024, month: 2, day: 5, hour: 4, minute: 15 });
  });
});
```

`src/time/solarTime.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { equationOfTimeMinutes, trueSolarTime } from './solarTime';

describe('solar time', () => {
  it('matches equation-of-time reference values (±1 min)', () => {
    expect(equationOfTimeMinutes(Date.UTC(2024, 1, 11, 12))).toBeCloseTo(-14.2, 0);
    expect(Math.abs(equationOfTimeMinutes(Date.UTC(2024, 3, 15, 12)))).toBeLessThan(1);
    expect(equationOfTimeMinutes(Date.UTC(2024, 6, 26, 12))).toBeCloseTo(-6.5, 0);
    expect(equationOfTimeMinutes(Date.UTC(2024, 10, 3, 12))).toBeCloseTo(16.4, 0);
  });

  it('computes true solar time from UTC and longitude', () => {
    // Beijing 14:30 DST (05:30 UTC), longitude 116.4 → ≈13:19 solar
    expect(trueSolarTime(Date.UTC(1990, 4, 15, 5, 30), 116.4))
      .toEqual({ year: 1990, month: 5, day: 15, hour: 13, minute: 19 });
    // New York 2024-02-04 09:00 UTC, longitude −74.006 → ≈03:50 solar
    expect(trueSolarTime(Date.UTC(2024, 1, 4, 9, 0), -74.006))
      .toEqual({ year: 2024, month: 2, day: 4, hour: 3, minute: 50 });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/time`
Expected: FAIL, the modules don't exist yet.

- [ ] **Step 3: Implement**

`src/time/tz.ts`:
```ts
import type { WallTime } from '../engine/types';

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

/** Offset of `timeZone` from UTC at the given instant, in minutes (e.g. +480 for UTC+8). */
export function tzOffsetMinutes(utcMs: number, timeZone: string): number {
  const parts = Object.fromEntries(
    formatterFor(timeZone).formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return Math.round((asUtc - utcMs) / 60000);
}

/** Wall time expressed as if it were UTC (used for arithmetic on wall times). */
export const wallToMs = (w: WallTime): number => Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute);

/**
 * The UTC instant at which clocks in `timeZone` showed `w`.
 * Two passes settle DST edges; a non-existent time (spring-forward gap) resolves to the pre-transition offset.
 */
export function wallTimeToUtc(w: WallTime, timeZone: string): number {
  const guess = wallToMs(w);
  const first = guess - tzOffsetMinutes(guess, timeZone) * 60000;
  return guess - tzOffsetMinutes(first, timeZone) * 60000;
}

/** Wall time at a fixed offset from UTC. */
export function utcToWall(utcMs: number, offsetMinutes: number): WallTime {
  const d = new Date(utcMs + offsetMinutes * 60000);
  return {
    year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
    hour: d.getUTCHours(), minute: d.getUTCMinutes(),
  };
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
}
```

`src/time/solarTime.ts`:
```ts
import type { WallTime } from '../engine/types';
import { utcToWall } from './tz';

/** Equation of time in minutes (apparent − mean solar time), NOAA approximation (±~0.5 min). */
export function equationOfTimeMinutes(utcMs: number): number {
  const d = new Date(utcMs);
  const y = d.getUTCFullYear();
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dayOfYear = Math.floor((utcMs - Date.UTC(y, 0, 1)) / 86400000) + 1;
  const hour = d.getUTCHours() + d.getUTCMinutes() / 60;
  const g = ((2 * Math.PI) / (leap ? 366 : 365)) * (dayOfYear - 1 + (hour - 12) / 24);
  return 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
}

/** Local apparent (true) solar time: UTC + 4 min per degree of longitude + equation of time. */
export function trueSolarTime(utcMs: number, longitude: number): WallTime {
  const offset = longitude * 4 + equationOfTimeMinutes(utcMs);
  return utcToWall(utcMs, offset);
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/time`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/time
git commit -m "feat(time): timezone conversion and true solar time"
```

---

### Task 4: Calendar adapter (lunar-javascript)

**Files:**
- Create: `src/engine/calendar.ts`
- Test: `src/engine/calendar.test.ts`

- [ ] **Step 1: Write the failing test**

`src/engine/calendar.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { computeCalendar, type CalendarInput } from './calendar';
import { pillarText } from './tables';
import type { NatalPillars } from './types';

const text = (p: NatalPillars) =>
  [p.year, p.month, p.day, p.hour].map((x) => (x ? pillarText(x) : '—')).join(' ');

const base: CalendarInput = {
  utcMs: Date.UTC(1990, 4, 15, 6, 30), // 14:30 Beijing
  solarWall: { year: 1990, month: 5, day: 15, hour: 14, minute: 30 },
  gender: 'male', dayChangesAt: 23, hourKnown: true,
};

describe('computeCalendar', () => {
  it('computes the four pillars', () => {
    expect(text(computeCalendar(base).pillars)).toBe('庚午 辛巳 庚辰 癸未');
  });

  it('switches year and month at 立春 (2024-02-04 16:27 CST)', () => {
    const at = (h: number, m: number) => computeCalendar({
      ...base,
      utcMs: Date.UTC(2024, 1, 4, h - 8, m),
      solarWall: { year: 2024, month: 2, day: 4, hour: h, minute: m },
    }).pillars;
    expect(pillarText(at(16, 20).year) + pillarText(at(16, 20).month)).toBe('癸卯乙丑');
    expect(pillarText(at(16, 40).year) + pillarText(at(16, 40).month)).toBe('甲辰丙寅');
  });

  it('uses the absolute instant for solar terms outside China', () => {
    // New York 04:00 EST = 09:00 UTC, after 立春 (08:27 UTC), although the local clock reads before 16:27
    const p = computeCalendar({
      ...base,
      utcMs: Date.UTC(2024, 1, 4, 9, 0),
      solarWall: { year: 2024, month: 2, day: 4, hour: 3, minute: 50 },
    }).pillars;
    expect(pillarText(p.year) + pillarText(p.month)).toBe('甲辰丙寅');
  });

  it('honours the Zi-hour day-change convention', () => {
    const zi = (dayChangesAt: 23 | 0) => computeCalendar({
      ...base, dayChangesAt,
      utcMs: Date.UTC(2024, 2, 10, 15, 30),
      solarWall: { year: 2024, month: 3, day: 10, hour: 23, minute: 30 },
    }).pillars;
    expect(pillarText(zi(23).day)).toBe('甲戌');
    expect(pillarText(zi(0).day)).toBe('癸酉');
  });

  it('omits the hour pillar when the time is unknown', () => {
    expect(computeCalendar({ ...base, hourKnown: false }).pillars.hour).toBeNull();
  });

  it('computes luck direction, start age and pillars', () => {
    const male = computeCalendar(base).luck;
    expect(male.forward).toBe(true);
    expect(male.startAge.years).toBe(7);
    expect(male.pillars).toHaveLength(10);
    expect(pillarText(male.pillars[0].pillar)).toBe('壬午');
    expect(male.pillars[0].startYear).toBe(1997);

    const female = computeCalendar({ ...base, gender: 'female' }).luck;
    expect(female.forward).toBe(false);
    expect(pillarText(female.pillars[0].pillar)).toBe('庚辰');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/engine/calendar.test.ts`
Expected: FAIL, "Failed to resolve import ./calendar".

- [ ] **Step 3: Implement**

`src/engine/calendar.ts`:
```ts
/**
 * The only module that touches lunar-javascript.
 *
 * Two frames:
 *  - Year/month pillars depend on solar terms, which are absolute instants. lunar-javascript tabulates
 *    them in Beijing time (UTC+8), so we express the birth instant in Beijing wall time for those.
 *  - Day/hour pillars follow the local sun, so they use local true solar time.
 */
import { Solar } from 'lunar-javascript';
import type { EightChar } from 'lunar-javascript';
import { parsePillar } from './tables';
import { utcToWall } from '../time/tz';
import type { Gender, NatalPillars, Pillar, WallTime } from './types';

const BEIJING_OFFSET_MINUTES = 480;

export interface CalendarInput {
  utcMs: number;
  /** Local wall time used for day/hour pillars (true solar time, or clock time if disabled). */
  solarWall: WallTime;
  gender: Gender;
  /** 23 = day changes at the start of the Zi hour (早子时); 0 = at midnight. */
  dayChangesAt: 23 | 0;
  hourKnown: boolean;
}

export interface RawLuck {
  forward: boolean;
  startAge: { years: number; months: number; days: number };
  pillars: { pillar: Pillar; startYear: number }[];
}

export interface CalendarResult {
  pillars: NatalPillars;
  luck: RawLuck;
}

const LUCK_PILLAR_COUNT = 10;

function eightCharAt(w: WallTime): EightChar {
  return Solar.fromYmdHms(w.year, w.month, w.day, w.hour, w.minute, 0).getLunar().getEightChar();
}

export function computeCalendar(input: CalendarInput): CalendarResult {
  const beijing = eightCharAt(utcToWall(input.utcMs, BEIJING_OFFSET_MINUTES));
  const local = eightCharAt(input.solarWall);
  local.setSect(input.dayChangesAt === 23 ? 1 : 2);

  const yun = beijing.getYun(input.gender === 'male' ? 1 : 0);
  // getDaYun()[0] is the pre-luck period with an empty pillar, so skip it.
  const daYun = yun.getDaYun(LUCK_PILLAR_COUNT + 1).slice(1);

  return {
    pillars: {
      year: parsePillar(beijing.getYear()),
      month: parsePillar(beijing.getMonth()),
      day: parsePillar(local.getDay()),
      hour: input.hourKnown ? parsePillar(local.getTime()) : null,
    },
    luck: {
      forward: yun.isForward(),
      startAge: { years: yun.getStartYear(), months: yun.getStartMonth(), days: yun.getStartDay() },
      pillars: daYun.map((d) => ({ pillar: parsePillar(d.getGanZhi()), startYear: d.getStartYear() })),
    },
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/engine/calendar.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/engine/calendar.ts src/engine/calendar.test.ts
git commit -m "feat(engine): calendar adapter with Beijing-frame solar terms"
```

---

### Task 5: Ten Gods and life stages

**Files:**
- Create: `src/engine/tenGods.ts`, `src/engine/lifeStages.ts`
- Test: `src/engine/tenGods.test.ts`, `src/engine/lifeStages.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/engine/tenGods.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { tenGod, TEN_GODS } from './tenGods';
import { STEM_CHARS } from './types';

describe('tenGod', () => {
  it('maps every stem relative to a 庚 Day Master', () => {
    expect(STEM_CHARS.map((s) => tenGod('庚', s))).toEqual([
      '偏财', '正财', '七杀', '正官', '偏印', '正印', '比肩', '劫财', '食神', '伤官',
    ]);
  });

  it('has English names', () => {
    expect(TEN_GODS['七杀']).toBe('Seven Killings');
  });
});
```

`src/engine/lifeStages.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { lifeStage } from './lifeStages';

describe('lifeStage', () => {
  it('runs forward for yang stems', () => {
    expect(lifeStage('甲', '亥').zh).toBe('长生');
    expect(lifeStage('甲', '卯').zh).toBe('帝旺');
    expect(lifeStage('庚', '午').zh).toBe('沐浴');
  });

  it('runs backward for yin stems', () => {
    expect(lifeStage('乙', '午').zh).toBe('长生');
    expect(lifeStage('乙', '寅').zh).toBe('帝旺');
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/engine/tenGods.test.ts src/engine/lifeStages.test.ts`
Expected: FAIL, the modules don't exist yet.

- [ ] **Step 3: Implement**

`src/engine/tenGods.ts`:
```ts
import { CONTROLS, GENERATES, stemInfo } from './tables';
import type { Stem } from './types';

export const TEN_GODS = {
  比肩: 'Friend',
  劫财: 'Rob Wealth',
  食神: 'Eating God',
  伤官: 'Hurting Officer',
  偏财: 'Indirect Wealth',
  正财: 'Direct Wealth',
  七杀: 'Seven Killings',
  正官: 'Direct Officer',
  偏印: 'Indirect Resource',
  正印: 'Direct Resource',
} as const;

export type TenGod = keyof typeof TEN_GODS;

/** How `other` relates to the Day Master. */
export function tenGod(dayStem: Stem, other: Stem): TenGod {
  const dm = stemInfo(dayStem);
  const o = stemInfo(other);
  const same = dm.polarity === o.polarity;
  if (dm.element === o.element) return same ? '比肩' : '劫财';
  if (GENERATES[dm.element] === o.element) return same ? '食神' : '伤官';
  if (CONTROLS[dm.element] === o.element) return same ? '偏财' : '正财';
  if (CONTROLS[o.element] === dm.element) return same ? '七杀' : '正官';
  return same ? '偏印' : '正印';
}
```

`src/engine/lifeStages.ts`:
```ts
import { branchIndex, stemInfo } from './tables';
import type { Branch, Stem } from './types';

export const LIFE_STAGES = [
  { zh: '长生', en: 'Growth' },
  { zh: '沐浴', en: 'Bath' },
  { zh: '冠带', en: 'Crowning' },
  { zh: '临官', en: 'Coming of Age' },
  { zh: '帝旺', en: 'Peak' },
  { zh: '衰', en: 'Decline' },
  { zh: '病', en: 'Sickness' },
  { zh: '死', en: 'Death' },
  { zh: '墓', en: 'Tomb' },
  { zh: '绝', en: 'Extinction' },
  { zh: '胎', en: 'Conception' },
  { zh: '养', en: 'Nurture' },
] as const;

export type LifeStage = (typeof LIFE_STAGES)[number];

/** Branch where each stem is "born" (长生). Yang stems advance, yin stems retreat. */
const GROWTH_BRANCH: Record<Stem, Branch> = {
  甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅', 己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯',
};

export function lifeStage(stem: Stem, branch: Branch): LifeStage {
  const start = branchIndex(GROWTH_BRANCH[stem]);
  const b = branchIndex(branch);
  const step = stemInfo(stem).polarity === 'yang' ? b - start : start - b;
  return LIFE_STAGES[((step % 12) + 12) % 12];
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/engine/tenGods.test.ts src/engine/lifeStages.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/engine/tenGods.ts src/engine/tenGods.test.ts src/engine/lifeStages.ts src/engine/lifeStages.test.ts
git commit -m "feat(engine): Ten Gods and twelve life stages"
```

---

### Task 6: Five-Element balance

**Files:**
- Create: `src/engine/elements.ts`
- Test: `src/engine/elements.test.ts`

- [ ] **Step 1: Write the failing test**

`src/engine/elements.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { elementBalance, toPercentages } from './elements';
import { parsePillar } from './tables';

const chart = {
  year: parsePillar('庚午'), month: parsePillar('辛巳'), day: parsePillar('庚辰'), hour: parsePillar('癸未'),
};

describe('elementBalance', () => {
  it('counts stems as 1 and hidden stems by weight', () => {
    const t = elementBalance(chart);
    expect(t.metal).toBeCloseTo(3.1);
    expect(t.earth).toBeCloseTo(1.8);
    expect(t.fire).toBeCloseTo(1.6);
    expect(t.water).toBeCloseTo(1.1);
    expect(t.wood).toBeCloseTo(0.4);
  });

  it('converts to percentages summing to 100', () => {
    const p = toPercentages(elementBalance(chart));
    expect(Object.values(p).reduce((a, b) => a + b, 0)).toBeCloseTo(100);
    expect(p.metal).toBeCloseTo(38.75);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/engine/elements.test.ts`
Expected: FAIL, the module doesn't exist yet.

- [ ] **Step 3: Implement**

`src/engine/elements.ts`:
```ts
import { hiddenStems, pillarEntries, stemInfo } from './tables';
import { ELEMENTS } from './types';
import type { Element, NatalPillars } from './types';

export type ElementTally = Record<Element, number>;

const emptyTally = (): ElementTally => ({ wood: 0, fire: 0, earth: 0, metal: 0, water: 0 });

/** Visible stems count 1 each; hidden stems count by their weight (main qi heaviest). */
export function elementBalance(p: NatalPillars): ElementTally {
  const tally = emptyTally();
  for (const [, pillar] of pillarEntries(p)) {
    tally[stemInfo(pillar.stem).element] += 1;
    for (const h of hiddenStems(pillar.branch)) tally[stemInfo(h.stem).element] += h.weight;
  }
  return tally;
}

export function toPercentages(t: ElementTally): ElementTally {
  const total = ELEMENTS.reduce((sum, e) => sum + t[e], 0);
  const out = emptyTally();
  for (const e of ELEMENTS) out[e] = total === 0 ? 0 : (t[e] / total) * 100;
  return out;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/engine/elements.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/engine/elements.ts src/engine/elements.test.ts
git commit -m "feat(engine): weighted five-element balance"
```

---

### Task 7: Day Master strength and favourable elements (user contribution)

**Files:**
- Create: `src/engine/strength.ts`
- Test: `src/engine/strength.test.ts`

- [ ] **Step 1: Write the failing test.** These are contract tests: any reasonable school's scoring must pass them.

`src/engine/strength.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { assessStrength, scoreDayMasterStrength } from './strength';
import { parsePillar } from './tables';

const strong = {
  year: parsePillar('庚申'), month: parsePillar('庚申'), day: parsePillar('庚申'), hour: parsePillar('庚申'),
};
const weak = {
  year: parsePillar('甲寅'), month: parsePillar('丙寅'), day: parsePillar('庚午'), hour: null,
};

describe('Day Master strength', () => {
  it('scores within 0–100', () => {
    for (const c of [strong, weak]) {
      const s = scoreDayMasterStrength(c);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(100);
    }
  });

  it('rates an all-metal chart as strong and a wood/fire chart as weak', () => {
    expect(scoreDayMasterStrength(strong)).toBeGreaterThan(70);
    expect(scoreDayMasterStrength(weak)).toBeLessThan(30);
  });

  it('favours draining elements for a strong Day Master', () => {
    const a = assessStrength(strong);
    expect(a.verdict).toBe('strong');
    expect(a.favourable).toEqual(['water', 'wood', 'fire']);
    expect(a.unfavourable).toEqual(['metal', 'earth']);
  });

  it('favours supporting elements for a weak Day Master', () => {
    const a = assessStrength(weak);
    expect(a.verdict).toBe('weak');
    expect(a.favourable).toEqual(['metal', 'earth']);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/engine/strength.test.ts`
Expected: FAIL, the module doesn't exist yet.

- [ ] **Step 3: Create the module, with `scoreDayMasterStrength` left for the user**

`src/engine/strength.ts`:
```ts
import { CONTROLS, GENERATES, hiddenStems, pillarEntries, stemInfo } from './tables';
import { ELEMENTS } from './types';
import type { Element, NatalPillars, Stem } from './types';

export type StrengthVerdict = 'strong' | 'balanced' | 'weak';

export interface StrengthAssessment {
  score: number; // 0–100, 50 = balanced
  verdict: StrengthVerdict;
  favourable: Element[];
  unfavourable: Element[];
}

const producerOf = (e: Element): Element => ELEMENTS.find((x) => GENERATES[x] === e)!;
const controllerOf = (e: Element): Element => ELEMENTS.find((x) => CONTROLS[x] === e)!;

/**
 * How supported the Day Master is, from 0 (no support) to 100 (fully supported).
 * "Support" = same element as the Day Master, or the element that produces it.
 */
export function scoreDayMasterStrength(p: NatalPillars): number {
  // USER CONTRIBUTION — see Step 4
}

export function assessStrength(p: NatalPillars): StrengthAssessment {
  const score = scoreDayMasterStrength(p);
  const verdict: StrengthVerdict = score >= 55 ? 'strong' : score <= 45 ? 'weak' : 'balanced';
  const dm = stemInfo(p.day.stem).element;
  const support = [dm, producerOf(dm)];
  const drain = [GENERATES[dm], CONTROLS[dm], controllerOf(dm)]; // output, wealth, officer
  const leansStrong = score >= 50;
  return {
    score,
    verdict,
    favourable: leansStrong ? drain : support,
    unfavourable: leansStrong ? support : drain,
  };
}
```
(`hiddenStems`, `pillarEntries` and `Stem` are imported for the implementation in Step 4. `npm run build` reports them as unused until it's written, which is expected.)

- [ ] **Step 4: Pause and ask the user to write `scoreDayMasterStrength`.** BaZi schools disagree on how much weight the month branch (月令, "month command") gets compared with roots elsewhere, and whether visible stems count less than hidden ones. This 5–10 line function decides how every chart's "strong/weak" verdict reads.

If the user prefers not to write it, use this reference implementation (month branch ×3, stems 1 each, hidden stems by weight, Day Master itself excluded):

```ts
export function scoreDayMasterStrength(p: NatalPillars): number {
  const dm = stemInfo(p.day.stem).element;
  const resource = producerOf(dm);
  const supports = (s: Stem) => {
    const e = stemInfo(s).element;
    return e === dm || e === resource;
  };
  let support = 0;
  let total = 0;
  for (const [key, pillar] of pillarEntries(p)) {
    if (key !== 'day') {
      total += 1;
      if (supports(pillar.stem)) support += 1;
    }
    const factor = key === 'month' ? 3 : 1; // 月令: the month branch dominates
    for (const h of hiddenStems(pillar.branch)) {
      total += h.weight * factor;
      if (supports(h.stem)) support += h.weight * factor;
    }
  }
  return total === 0 ? 50 : (100 * support) / total;
}
```
- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run src/engine/strength.test.ts`
Expected: PASS (4 tests). The reference implementation gives the strong chart 80 and the weak chart 10.

- [ ] **Step 6: Commit**

```bash
git add src/engine/strength.ts src/engine/strength.test.ts
git commit -m "feat(engine): Day Master strength and favourable elements"
```

---

### Task 8: Luck, Annual and Monthly pillars

**Files:**
- Create: `src/engine/luck.ts`
- Test: `src/engine/luck.test.ts`

- [ ] **Step 1: Write the failing test**

`src/engine/luck.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { buildLuckPillars, yearPillar, monthPillars, annualPillars, currentLuckIndex } from './luck';
import { parsePillar, pillarText } from './tables';
import type { RawLuck } from './calendar';

const raw: RawLuck = {
  forward: true,
  startAge: { years: 7, months: 2, days: 20 },
  pillars: [
    { pillar: parsePillar('壬午'), startYear: 1997 },
    { pillar: parsePillar('癸未'), startYear: 2007 },
    { pillar: parsePillar('甲申'), startYear: 2017 },
  ],
};

describe('luck', () => {
  it('enriches luck pillars with ages, years and Ten Gods', () => {
    const lp = buildLuckPillars(raw, '庚');
    expect(lp[0]).toMatchObject({ startYear: 1997, endYear: 2006, startAge: 7, tenGod: '食神' });
    expect(lp[2]).toMatchObject({ startAge: 27, tenGod: '偏财' });
  });

  it('finds the current luck pillar', () => {
    const lp = buildLuckPillars(raw, '庚');
    expect(currentLuckIndex(lp, 1990)).toBe(-1);
    expect(currentLuckIndex(lp, 2010)).toBe(1);
    expect(currentLuckIndex(lp, 2026)).toBe(2);
  });

  it('computes year pillars', () => {
    expect(pillarText(yearPillar(1984))).toBe('甲子');
    expect(pillarText(yearPillar(1997))).toBe('丁丑');
    expect(pillarText(yearPillar(2024))).toBe('甲辰');
  });

  it('computes the 12 month pillars of a year, starting at 寅', () => {
    expect(monthPillars(1997).map(pillarText).join(',')).toBe(
      '壬寅,癸卯,甲辰,乙巳,丙午,丁未,戊申,己酉,庚戌,辛亥,壬子,癸丑',
    );
    expect(pillarText(monthPillars(2024)[0])).toBe('丙寅');
  });

  it('lists the ten annual pillars of a luck pillar', () => {
    const years = annualPillars(buildLuckPillars(raw, '庚')[0], '庚');
    expect(years).toHaveLength(10);
    expect(years[0]).toMatchObject({ year: 1997, tenGod: '正官' });
    expect(pillarText(years[0].pillar)).toBe('丁丑');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/engine/luck.test.ts`
Expected: FAIL, the module doesn't exist yet.

- [ ] **Step 3: Implement**

`src/engine/luck.ts`:
```ts
import type { RawLuck } from './calendar';
import { branchAt, pillarAt, stemAt, stemIndex } from './tables';
import { tenGod, type TenGod } from './tenGods';
import type { Pillar, Stem } from './types';

export interface LuckPillar {
  pillar: Pillar;
  tenGod: TenGod;
  startYear: number;
  endYear: number;
  /** Age in whole years when this period begins. */
  startAge: number;
}

export interface AnnualPillar {
  year: number;
  pillar: Pillar;
  tenGod: TenGod;
}

export function buildLuckPillars(raw: RawLuck, dayStem: Stem): LuckPillar[] {
  return raw.pillars.map((lp, i) => ({
    pillar: lp.pillar,
    tenGod: tenGod(dayStem, lp.pillar.stem),
    startYear: lp.startYear,
    endYear: lp.startYear + 9,
    startAge: raw.startAge.years + 10 * i,
  }));
}

/** -1 if `year` is before the first luck pillar starts. */
export function currentLuckIndex(pillars: LuckPillar[], year: number): number {
  return pillars.findIndex((p) => year >= p.startYear && year <= p.endYear);
}

/** Pillar of a Gregorian year (valid from 立春 of that year). 1984 = 甲子. */
export const yearPillar = (year: number): Pillar => pillarAt(year - 4);

/** The 12 solar-month pillars of a year, 寅 month first (五虎遁). */
export function monthPillars(year: number): Pillar[] {
  const firstStem = (stemIndex(yearPillar(year).stem) % 5) * 2 + 2;
  return Array.from({ length: 12 }, (_, i) => ({ stem: stemAt(firstStem + i), branch: branchAt(2 + i) }));
}

export function annualPillars(lp: LuckPillar, dayStem: Stem): AnnualPillar[] {
  return Array.from({ length: 10 }, (_, i) => {
    const year = lp.startYear + i;
    const pillar = yearPillar(year);
    return { year, pillar, tenGod: tenGod(dayStem, pillar.stem) };
  });
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/engine/luck.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/engine/luck.ts src/engine/luck.test.ts
git commit -m "feat(engine): luck, annual and monthly pillars"
```

---

### Task 9: Interactions

**Files:**
- Create: `src/engine/interactions.ts`
- Test: `src/engine/interactions.test.ts`

- [ ] **Step 1: Write the failing test**

`src/engine/interactions.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { findInteractions, type Interaction, type LabelledPillar } from './interactions';
import { parsePillar } from './tables';

const items = (...gz: string[]): LabelledPillar[] =>
  gz.map((g, i) => ({ key: ['year', 'month', 'day', 'hour'][i], pillar: parsePillar(g) }));
const summary = (xs: Interaction[]) => xs.map((x) => `${x.type}:${x.chars}:${x.members.join(',')}`).sort();

describe('findInteractions', () => {
  it('finds six-combination and directional combination', () => {
    expect(summary(findInteractions(items('庚午', '辛巳', '庚辰', '癸未')))).toEqual([
      'directional:巳午未:year,month,hour',
      'sixCombine:午未:year,hour',
    ].sort());
  });

  it('finds stem and branch relations', () => {
    expect(summary(findInteractions(items('甲子', '己卯', '庚午', '甲申')))).toEqual([
      'clash:子午:year,day',
      'destruction:卯午:month,day',
      'halfHarmony:申子:year,hour',
      'punishment:子卯:year,month',
      'stemClash:庚甲:day,hour',
      'stemClash:甲庚:year,day',
      'stemCombine:己甲:month,hour',
      'stemCombine:甲己:year,month',
    ].sort());
  });

  it('finds full three-harmony and self-punishment', () => {
    const s = summary(findInteractions(items('甲申', '丙子', '戊辰', '庚辰')));
    expect(s).toContain('threeHarmony:申子辰:year,month,day,hour');
    expect(s).toContain('punishment:辰辰:day,hour');
  });

  it('attaches the transformed element to combinations', () => {
    const six = findInteractions(items('庚午', '辛巳', '庚辰', '癸未')).find((x) => x.type === 'sixCombine');
    expect(six?.element).toBe('fire');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/engine/interactions.test.ts`
Expected: FAIL, the module doesn't exist yet.

- [ ] **Step 3: Implement**

`src/engine/interactions.ts`:
```ts
import { branchIndex } from './tables';
import type { Branch, Element, Pillar, Stem } from './types';

export type InteractionType =
  | 'stemCombine' | 'stemClash'
  | 'sixCombine' | 'threeHarmony' | 'halfHarmony' | 'directional'
  | 'clash' | 'harm' | 'punishment' | 'destruction';

export const INTERACTION_LABELS: Record<InteractionType, { zh: string; en: string }> = {
  stemCombine: { zh: '天干合', en: 'Stem Combination' },
  stemClash: { zh: '天干冲', en: 'Stem Clash' },
  sixCombine: { zh: '六合', en: 'Six Combination' },
  threeHarmony: { zh: '三合', en: 'Three Harmony' },
  halfHarmony: { zh: '半合', en: 'Half Harmony' },
  directional: { zh: '三会', en: 'Directional Combination' },
  clash: { zh: '冲', en: 'Clash' },
  harm: { zh: '害', en: 'Harm' },
  punishment: { zh: '刑', en: 'Punishment' },
  destruction: { zh: '破', en: 'Destruction' },
};

/** A pillar tagged with where it comes from: 'year' | 'month' | 'day' | 'hour' | 'luck' | 'annual'. */
export interface LabelledPillar {
  key: string;
  pillar: Pillar;
}

export interface Interaction {
  type: InteractionType;
  /** Keys of the participating pillars, in input order. */
  members: string[];
  /** The characters involved, e.g. '子午'. */
  chars: string;
  element?: Element;
}

const STEM_COMBOS: [Stem, Stem, Element][] = [
  ['甲', '己', 'earth'], ['乙', '庚', 'metal'], ['丙', '辛', 'water'], ['丁', '壬', 'wood'], ['戊', '癸', 'fire'],
];
const STEM_CLASHES: [Stem, Stem][] = [['甲', '庚'], ['乙', '辛'], ['丙', '壬'], ['丁', '癸']];
const SIX_COMBOS: [Branch, Branch, Element][] = [
  ['子', '丑', 'earth'], ['寅', '亥', 'wood'], ['卯', '戌', 'fire'],
  ['辰', '酉', 'metal'], ['巳', '申', 'water'], ['午', '未', 'fire'],
];
const HARMS: [Branch, Branch][] = [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']];
const DESTRUCTIONS: [Branch, Branch][] = [['子', '酉'], ['卯', '午'], ['辰', '丑'], ['未', '戌'], ['寅', '亥'], ['巳', '申']];
const PUNISHMENTS: [Branch, Branch][] = [
  ['寅', '巳'], ['巳', '申'], ['申', '寅'], // 无恩之刑
  ['丑', '戌'], ['戌', '未'], ['未', '丑'], // 恃势之刑
  ['子', '卯'], // 无礼之刑
];
const SELF_PUNISH: Branch[] = ['辰', '午', '酉', '亥'];
/** Three Harmony frames; the middle branch is the cardinal one required for a half harmony. */
const HARMONY_FRAMES: [Branch[], Element][] = [
  [['申', '子', '辰'], 'water'], [['亥', '卯', '未'], 'wood'],
  [['寅', '午', '戌'], 'fire'], [['巳', '酉', '丑'], 'metal'],
];
const DIRECTIONAL_FRAMES: [Branch[], Element][] = [
  [['寅', '卯', '辰'], 'wood'], [['巳', '午', '未'], 'fire'],
  [['申', '酉', '戌'], 'metal'], [['亥', '子', '丑'], 'water'],
];

const isPair = <T>(a: T, b: T, [x, y]: readonly [T, T, ...unknown[]]) => (a === x && b === y) || (a === y && b === x);

export function findInteractions(items: LabelledPillar[]): Interaction[] {
  const out: Interaction[] = [];

  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      const members = [a.key, b.key];
      const sa = a.pillar.stem, sb = b.pillar.stem;
      const ba = a.pillar.branch, bb = b.pillar.branch;

      const stemCombo = STEM_COMBOS.find((c) => isPair(sa, sb, c));
      if (stemCombo) out.push({ type: 'stemCombine', members, chars: sa + sb, element: stemCombo[2] });
      if (STEM_CLASHES.some((c) => isPair(sa, sb, c))) out.push({ type: 'stemClash', members, chars: sa + sb });

      const chars = ba + bb;
      const six = SIX_COMBOS.find((c) => isPair(ba, bb, c));
      if (six) out.push({ type: 'sixCombine', members, chars, element: six[2] });
      if (Math.abs(branchIndex(ba) - branchIndex(bb)) === 6) out.push({ type: 'clash', members, chars });
      if (HARMS.some((c) => isPair(ba, bb, c))) out.push({ type: 'harm', members, chars });
      if (DESTRUCTIONS.some((c) => isPair(ba, bb, c))) out.push({ type: 'destruction', members, chars });
      if (PUNISHMENTS.some((c) => isPair(ba, bb, c)) || (ba === bb && SELF_PUNISH.includes(ba))) {
        out.push({ type: 'punishment', members, chars });
      }
    }
  }

  const present = new Set(items.map((x) => x.pillar.branch));
  const membersOf = (frame: Branch[]) => items.filter((x) => frame.includes(x.pillar.branch)).map((x) => x.key);

  for (const [frame, element] of HARMONY_FRAMES) {
    const have = frame.filter((b) => present.has(b));
    if (have.length === 3) {
      out.push({ type: 'threeHarmony', members: membersOf(frame), chars: frame.join(''), element });
    } else if (have.length === 2 && have.includes(frame[1])) {
      out.push({ type: 'halfHarmony', members: membersOf(have), chars: have.join(''), element });
    }
  }
  for (const [frame, element] of DIRECTIONAL_FRAMES) {
    if (frame.every((b) => present.has(b))) {
      out.push({ type: 'directional', members: membersOf(frame), chars: frame.join(''), element });
    }
  }

  return out;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/engine/interactions.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/engine/interactions.ts src/engine/interactions.test.ts
git commit -m "feat(engine): stem and branch interactions"
```

---

### Task 10: Symbolic stars (神煞)

**Files:**
- Create: `src/engine/stars.ts`
- Test: `src/engine/stars.test.ts`

- [ ] **Step 1: Write the failing test**

`src/engine/stars.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { findStars, STARS } from './stars';
import { parsePillar } from './tables';

const hits = (y: string, m: string, d: string, h: string | null) =>
  findStars({ year: parsePillar(y), month: parsePillar(m), day: parsePillar(d), hour: h ? parsePillar(h) : null })
    .map((s) => `${s.id}:${s.pillar}`).sort();

describe('findStars', () => {
  it('finds stars for the reference chart', () => {
    expect(hits('庚午', '辛巳', '庚辰', '癸未')).toEqual(['canopy:day', 'generalStar:year', 'nobleman:hour']);
  });

  it('marks void branches', () => {
    const s = hits('壬戌', '甲寅', '甲子', '乙亥');
    expect(s).toContain('kongWang:year');
    expect(s).toContain('kongWang:hour');
  });

  it('skips the hour pillar when unknown', () => {
    expect(hits('庚午', '辛巳', '庚辰', null)).toEqual(['canopy:day', 'generalStar:year']);
  });

  it('labels every star', () => {
    expect(STARS.nobleman).toEqual({ zh: '天乙贵人', en: 'Nobleman' });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/engine/stars.test.ts`
Expected: FAIL, the module doesn't exist yet.

- [ ] **Step 3: Implement**

`src/engine/stars.ts`:
```ts
import { branchAt, branchIndex, pillarEntries, voidBranches } from './tables';
import type { Branch, NatalPillars, PillarKey, Stem } from './types';

export type StarId =
  | 'nobleman' | 'academic' | 'goatBlade' | 'prosperity'
  | 'peachBlossom' | 'travellingHorse' | 'canopy' | 'generalStar'
  | 'kongWang' | 'redPhoenix' | 'heavenlyJoy';

export const STARS: Record<StarId, { zh: string; en: string }> = {
  nobleman: { zh: '天乙贵人', en: 'Nobleman' },
  academic: { zh: '文昌', en: 'Academic Star' },
  goatBlade: { zh: '羊刃', en: 'Goat Blade' },
  prosperity: { zh: '禄神', en: 'Prosperity Star' },
  peachBlossom: { zh: '桃花', en: 'Peach Blossom' },
  travellingHorse: { zh: '驿马', en: 'Travelling Horse' },
  canopy: { zh: '华盖', en: 'Canopy' },
  generalStar: { zh: '将星', en: 'General Star' },
  kongWang: { zh: '空亡', en: 'Void' },
  redPhoenix: { zh: '红鸾', en: 'Red Phoenix' },
  heavenlyJoy: { zh: '天喜', en: 'Heavenly Joy' },
};

export interface StarHit {
  id: StarId;
  pillar: PillarKey;
}

// Keyed by Day Master (and, for Nobleman, the year stem too)
const NOBLEMAN: Record<Stem, Branch[]> = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  辛: ['寅', '午'],
  壬: ['巳', '卯'], 癸: ['巳', '卯'],
};
const ACADEMIC: Record<Stem, Branch> = {
  甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯',
};
const GOAT_BLADE: Partial<Record<Stem, Branch>> = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };
const PROSPERITY: Record<Stem, Branch> = {
  甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
};

// Keyed by the Three-Harmony frame of the year or day branch
type GroupStar = 'peachBlossom' | 'travellingHorse' | 'canopy' | 'generalStar';
const FRAME_OF: Record<Branch, '申子辰' | '寅午戌' | '巳酉丑' | '亥卯未'> = {
  申: '申子辰', 子: '申子辰', 辰: '申子辰',
  寅: '寅午戌', 午: '寅午戌', 戌: '寅午戌',
  巳: '巳酉丑', 酉: '巳酉丑', 丑: '巳酉丑',
  亥: '亥卯未', 卯: '亥卯未', 未: '亥卯未',
};
const GROUP_STARS: Record<GroupStar, Record<string, Branch>> = {
  peachBlossom: { 申子辰: '酉', 寅午戌: '卯', 巳酉丑: '午', 亥卯未: '子' },
  travellingHorse: { 申子辰: '寅', 寅午戌: '申', 巳酉丑: '亥', 亥卯未: '巳' },
  canopy: { 申子辰: '辰', 寅午戌: '戌', 巳酉丑: '丑', 亥卯未: '未' },
  generalStar: { 申子辰: '子', 寅午戌: '午', 巳酉丑: '酉', 亥卯未: '卯' },
};

export function findStars(p: NatalPillars): StarHit[] {
  const entries = pillarEntries(p);
  const hits = new Map<string, StarHit>();
  const mark = (id: StarId, targets: Branch[]) => {
    for (const [key, pillar] of entries) {
      if (targets.includes(pillar.branch)) hits.set(`${id}:${key}`, { id, pillar: key });
    }
  };

  const dm = p.day.stem;
  mark('nobleman', [...NOBLEMAN[dm], ...NOBLEMAN[p.year.stem]]);
  mark('academic', [ACADEMIC[dm]]);
  const blade = GOAT_BLADE[dm];
  if (blade) mark('goatBlade', [blade]);
  mark('prosperity', [PROSPERITY[dm]]);

  for (const id of Object.keys(GROUP_STARS) as GroupStar[]) {
    mark(id, [GROUP_STARS[id][FRAME_OF[p.year.branch]], GROUP_STARS[id][FRAME_OF[p.day.branch]]]);
  }

  mark('kongWang', voidBranches(p.day));

  const redPhoenix = branchAt(3 - branchIndex(p.year.branch)); // 子→卯, 丑→寅, … counting backwards
  mark('redPhoenix', [redPhoenix]);
  mark('heavenlyJoy', [branchAt(branchIndex(redPhoenix) + 6)]);

  return [...hits.values()];
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/engine/stars.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/engine/stars.ts src/engine/stars.test.ts
git commit -m "feat(engine): symbolic stars"
```

---

### Task 11: buildChart composition

**Files:**
- Create: `src/engine/chart.ts`
- Test: `src/engine/chart.test.ts`

- [ ] **Step 1: Write the failing test**

`src/engine/chart.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { buildChart, type BirthInput } from './chart';
import { pillarText } from './tables';

const beijing: BirthInput = {
  name: 'Test',
  gender: 'male',
  date: { year: 1990, month: 5, day: 15 },
  time: { hour: 14, minute: 30 },
  place: { name: 'Beijing', lat: 39.9, lng: 116.4, timeZone: 'Asia/Shanghai' },
  dayChangesAt: 23,
  useSolarTime: true,
};
const NOW = new Date(Date.UTC(2026, 10, 30));

describe('buildChart', () => {
  it('builds a complete chart', () => {
    const c = buildChart(beijing, NOW);
    expect(c.pillars.map((p) => pillarText(p.pillar)).join(' ')).toBe('庚午 辛巳 庚辰 癸未');
    expect(c.dayMaster).toBe('庚');
    expect(c.solar).toEqual({ year: 1990, month: 5, day: 15, hour: 13, minute: 19 });
    expect(c.solarDeltaMinutes).toBe(-71);
    expect(c.pillars[2].stemTenGod).toBeNull();
    expect(c.pillars[3].stemTenGod).toBe('伤官');
    expect(c.pillars[0].hidden.map((h) => h.tenGod)).toEqual(['正官', '正印']);
    expect(c.pillars[0].naYin.zh).toBe('路旁土');
    expect(c.pillars[0].lifeStage.zh).toBe('沐浴');
    expect(c.elements.metal).toBeCloseTo(3.1);
    expect(c.luck.pillars[0].startYear).toBe(1997);
    expect(c.luck.currentIndex).toBe(2);
    expect(c.interactions.length).toBe(2);
    expect(c.stars.length).toBe(3);
    expect(c.voidBranches).toEqual(['申', '酉']);
  });

  it('uses clock time when solar time is off', () => {
    const c = buildChart({ ...beijing, useSolarTime: false }, NOW);
    expect(c.solarDeltaMinutes).toBe(0);
    expect(c.solar).toEqual(c.clock);
  });

  it('handles unknown birth time', () => {
    const c = buildChart({ ...beijing, time: null }, NOW);
    expect(c.pillars.map((p) => p.key)).toEqual(['year', 'month', 'day']);
    expect(c.stars.every((s) => s.pillar !== 'hour')).toBe(true);
  });

  it('handles births outside China near a solar term', () => {
    const c = buildChart({
      ...beijing,
      date: { year: 2024, month: 2, day: 4 },
      time: { hour: 4, minute: 0 },
      place: { name: 'New York', lat: 40.71, lng: -74.006, timeZone: 'America/New_York' },
    }, NOW);
    expect(pillarText(c.pillars[0].pillar) + pillarText(c.pillars[1].pillar)).toBe('甲辰丙寅');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/engine/chart.test.ts`
Expected: FAIL, the module doesn't exist yet.

- [ ] **Step 3: Implement**

`src/engine/chart.ts`:
```ts
import { computeCalendar } from './calendar';
import { elementBalance, type ElementTally } from './elements';
import { findInteractions, type Interaction } from './interactions';
import { lifeStage, type LifeStage } from './lifeStages';
import { buildLuckPillars, currentLuckIndex, type LuckPillar } from './luck';
import { findStars, type StarHit } from './stars';
import { assessStrength, type StrengthAssessment } from './strength';
import { hiddenStems, naYin, pillarEntries, voidBranches, type NaYin } from './tables';
import { tenGod, type TenGod } from './tenGods';
import type { Branch, Gender, Pillar, PillarKey, Stem, WallTime } from './types';
import { trueSolarTime } from '../time/solarTime';
import { wallTimeToUtc, wallToMs } from '../time/tz';

export interface BirthPlace {
  name: string;
  lat: number;
  lng: number;
  timeZone: string;
}

export interface BirthInput {
  name?: string;
  gender: Gender;
  date: { year: number; month: number; day: number };
  /** null = unknown birth time */
  time: { hour: number; minute: number } | null;
  place: BirthPlace;
  dayChangesAt: 23 | 0;
  useSolarTime: boolean;
}

export interface PillarDetail {
  key: PillarKey;
  pillar: Pillar;
  /** null for the day pillar: its stem is the Day Master itself. */
  stemTenGod: TenGod | null;
  hidden: { stem: Stem; weight: number; tenGod: TenGod }[];
  naYin: NaYin;
  /** The Day Master's life stage in this pillar's branch. */
  lifeStage: LifeStage;
}

export interface Chart {
  input: BirthInput;
  clock: WallTime;
  solar: WallTime;
  /** solar − clock, in minutes */
  solarDeltaMinutes: number;
  dayMaster: Stem;
  pillars: PillarDetail[];
  elements: ElementTally;
  strength: StrengthAssessment;
  luck: {
    forward: boolean;
    startAge: { years: number; months: number; days: number };
    pillars: LuckPillar[];
    currentIndex: number;
  };
  interactions: Interaction[];
  stars: StarHit[];
  voidBranches: [Branch, Branch];
}

const NOON = { hour: 12, minute: 0 };

export function buildChart(input: BirthInput, now: Date = new Date()): Chart {
  const clock: WallTime = { ...input.date, ...(input.time ?? NOON) };
  const utcMs = wallTimeToUtc(clock, input.place.timeZone);
  const solar = input.useSolarTime ? trueSolarTime(utcMs, input.place.lng) : clock;

  const cal = computeCalendar({
    utcMs,
    solarWall: solar,
    gender: input.gender,
    dayChangesAt: input.dayChangesAt,
    hourKnown: input.time !== null,
  });
  const p = cal.pillars;
  const dm = p.day.stem;

  const pillars: PillarDetail[] = pillarEntries(p).map(([key, pillar]) => ({
    key,
    pillar,
    stemTenGod: key === 'day' ? null : tenGod(dm, pillar.stem),
    hidden: hiddenStems(pillar.branch).map((h) => ({ ...h, tenGod: tenGod(dm, h.stem) })),
    naYin: naYin(pillar),
    lifeStage: lifeStage(dm, pillar.branch),
  }));

  const luckPillars = buildLuckPillars(cal.luck, dm);

  return {
    input,
    clock,
    solar,
    solarDeltaMinutes: Math.round((wallToMs(solar) - wallToMs(clock)) / 60000),
    dayMaster: dm,
    pillars,
    elements: elementBalance(p),
    strength: assessStrength(p),
    luck: {
      forward: cal.luck.forward,
      startAge: cal.luck.startAge,
      pillars: luckPillars,
      currentIndex: currentLuckIndex(luckPillars, now.getUTCFullYear()),
    },
    interactions: findInteractions(pillarEntries(p).map(([key, pillar]) => ({ key, pillar }))),
    stars: findStars(p),
    voidBranches: voidBranches(p.day),
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/engine/chart.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/engine/chart.ts src/engine/chart.test.ts
git commit -m "feat(engine): buildChart composition"
```

---

### Task 12: Share-URL encoding

**Files:**
- Create: `src/share/url.ts`
- Test: `src/share/url.test.ts`

- [ ] **Step 1: Write the failing test**

`src/share/url.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { encodeInput, decodeInput } from './url';
import type { BirthInput } from '../engine/chart';

const full: BirthInput = {
  name: 'Mei Lin',
  gender: 'female',
  date: { year: 1990, month: 5, day: 15 },
  time: { hour: 4, minute: 5 },
  place: { name: 'São Paulo', lat: -23.55, lng: -46.64, timeZone: 'America/Sao_Paulo' },
  dayChangesAt: 0,
  useSolarTime: true,
};

describe('share url', () => {
  it('round-trips a full input', () => {
    expect(decodeInput(encodeInput(full))).toEqual(full);
  });

  it('round-trips unknown time and no name', () => {
    const minimal: BirthInput = { ...full, name: undefined, time: null, dayChangesAt: 23, useSolarTime: false };
    const qs = encodeInput(minimal);
    expect(qs).not.toContain('t=');
    expect(qs).not.toContain('n=');
    expect(decodeInput(qs)).toEqual(minimal);
  });

  it('rejects malformed input', () => {
    expect(decodeInput('')).toBeNull();
    expect(decodeInput('g=x&d=1990-05-15&la=1&lo=1&tz=UTC&p=X')).toBeNull();
    expect(decodeInput(encodeInput(full).replace('America%2FSao_Paulo', 'Not%2FAZone'))).toBeNull();
    expect(decodeInput(encodeInput(full).replace('1990-05-15', '1990-13-40'))).toBeNull();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/share/url.test.ts`
Expected: FAIL, the module doesn't exist yet.

- [ ] **Step 3: Implement**

`src/share/url.ts`:
```ts
import type { BirthInput } from '../engine/chart';
import { isValidTimeZone } from '../time/tz';

const pad = (n: number) => String(n).padStart(2, '0');

export function encodeInput(i: BirthInput): string {
  const q = new URLSearchParams();
  if (i.name) q.set('n', i.name);
  q.set('g', i.gender === 'male' ? 'm' : 'f');
  q.set('d', `${i.date.year}-${pad(i.date.month)}-${pad(i.date.day)}`);
  if (i.time) q.set('t', `${pad(i.time.hour)}:${pad(i.time.minute)}`);
  q.set('p', i.place.name);
  q.set('la', String(i.place.lat));
  q.set('lo', String(i.place.lng));
  q.set('tz', i.place.timeZone);
  q.set('zc', String(i.dayChangesAt));
  q.set('st', i.useSolarTime ? '1' : '0');
  return q.toString();
}

/** Returns null for anything incomplete or invalid. */
export function decodeInput(qs: string): BirthInput | null {
  const q = new URLSearchParams(qs);
  const g = q.get('g');
  const d = q.get('d')?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const t = q.get('t');
  const tm = t?.match(/^(\d{2}):(\d{2})$/);
  const lat = Number(q.get('la'));
  const lng = Number(q.get('lo'));
  const tz = q.get('tz');
  const place = q.get('p');

  if ((g !== 'm' && g !== 'f') || !d || !tz || place === null) return null;
  if (t !== null && !tm) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || q.get('la') === null || q.get('lo') === null) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || !isValidTimeZone(tz)) return null;

  const [year, month, day] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;

  const time = tm ? { hour: Number(tm[1]), minute: Number(tm[2]) } : null;
  if (time && (time.hour > 23 || time.minute > 59)) return null;

  return {
    name: q.get('n') ?? undefined,
    gender: g === 'm' ? 'male' : 'female',
    date: { year, month, day },
    time,
    place: { name: place, lat, lng, timeZone: tz },
    dayChangesAt: q.get('zc') === '0' ? 0 : 23,
    useSolarTime: q.get('st') !== '0',
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/share/url.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/share
git commit -m "feat(share): encode and decode birth input in URL"
```

---

### Task 13: City data and search

**Files:**
- Create: `scripts/build-cities.mjs`, `public/cities.json` (generated), `src/time/geocode.ts`
- Test: `src/time/geocode.test.ts`

- [ ] **Step 1: Write the failing test**

`src/time/geocode.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { searchCities, type CityRow } from './geocode';

// Sorted by population, as the build script outputs them
const rows: CityRow[] = [
  ['São Paulo', 'Sao Paulo', 'BR', -23.55, -46.64, 'America/Sao_Paulo'],
  ['Kuala Lumpur', '', 'MY', 3.14, 101.69, 'Asia/Kuala_Lumpur'],
  ['Kuantan', '', 'MY', 3.81, 103.33, 'Asia/Kuala_Lumpur'],
  ['Lumut', '', 'MY', 4.23, 100.63, 'Asia/Kuala_Lumpur'],
];

describe('searchCities', () => {
  it('returns prefix matches in population order', () => {
    expect(searchCities(rows, 'kua').map((c) => c.name)).toEqual(['Kuala Lumpur', 'Kuantan']);
  });

  it('ignores diacritics and case', () => {
    expect(searchCities(rows, 'SÃO')[0]).toEqual({
      name: 'São Paulo', countryCode: 'BR', lat: -23.55, lng: -46.64, timeZone: 'America/Sao_Paulo',
    });
  });

  it('falls back to substring matches after prefix matches', () => {
    expect(searchCities(rows, 'lum').map((c) => c.name)).toEqual(['Lumut', 'Kuala Lumpur']);
  });

  it('needs at least 2 characters and respects the limit', () => {
    expect(searchCities(rows, 'k')).toEqual([]);
    expect(searchCities(rows, 'ku', 1)).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/time/geocode.test.ts`
Expected: FAIL, the module doesn't exist yet.

- [ ] **Step 3: Implement the search module**

`src/time/geocode.ts`:
```ts
/** [name, asciiName ('' if same as name), countryCode, lat, lng, IANA timeZone] — sorted by population desc. */
export type CityRow = [string, string, string, number, number, string];

export interface City {
  name: string;
  countryCode: string;
  lat: number;
  lng: number;
  timeZone: string;
}

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const toCity = (r: CityRow): City => ({ name: r[0], countryCode: r[2], lat: r[3], lng: r[4], timeZone: r[5] });

export function searchCities(rows: CityRow[], query: string, limit = 8): City[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const prefix: City[] = [];
  const contains: City[] = [];
  for (const r of rows) {
    const n = normalize(r[1] || r[0]);
    if (n.startsWith(q)) {
      prefix.push(toCity(r));
      if (prefix.length >= limit) break;
    } else if (contains.length < limit && n.includes(q)) {
      contains.push(toCity(r));
    }
  }
  return [...prefix, ...contains].slice(0, limit);
}

let cache: Promise<CityRow[]> | null = null;

/** Lazy-loads the bundled city list once; a failed load can be retried. */
export function loadCities(): Promise<CityRow[]> {
  cache ??= fetch(`${import.meta.env.BASE_URL}cities.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load city list (${r.status})`);
      return r.json() as Promise<CityRow[]>;
    })
    .catch((e) => {
      cache = null;
      throw e;
    });
  return cache;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/time/geocode.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Write the data build script**

`scripts/build-cities.mjs`:
```js
// Builds public/cities.json from GeoNames cities15000 (CC BY 4.0, https://www.geonames.org).
// Run: npm run build:cities
import { unzipSync, strFromU8 } from 'fflate';
import { mkdirSync, writeFileSync } from 'node:fs';

const SOURCE = 'https://download.geonames.org/export/dump/cities15000.zip';

const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`Download failed: ${res.status} ${res.statusText}`);
const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
const text = strFromU8(files['cities15000.txt']);

// Columns: 1 name, 2 asciiname, 4 lat, 5 lng, 8 country code, 14 population, 17 timezone
const rows = text
  .split('\n')
  .filter(Boolean)
  .map((line) => line.split('\t'))
  .filter((c) => c[17])
  .map((c) => ({ name: c[1], ascii: c[2], cc: c[8], lat: +c[4], lng: +c[5], pop: +c[14], tz: c[17] }))
  .sort((a, b) => b.pop - a.pop)
  .map((r) => [
    r.name,
    r.ascii === r.name ? '' : r.ascii,
    r.cc,
    Math.round(r.lat * 100) / 100,
    Math.round(r.lng * 100) / 100,
    r.tz,
  ]);

mkdirSync('public', { recursive: true });
writeFileSync('public/cities.json', JSON.stringify(rows));
console.log(`Wrote ${rows.length} cities to public/cities.json`);
```

In `package.json` → `"scripts"`, add `"build:cities": "node scripts/build-cities.mjs"`.

- [ ] **Step 6: Generate the data**

Run: `npm run build:cities`
Expected: `Wrote 2xxxx cities to public/cities.json` (about 33k rows, ~2 MB raw, much smaller gzipped).
Check: `node -e "const c=require('./public/cities.json');console.log(c.length, c[0])"` prints a large count and the most populous city first.

- [ ] **Step 7: Commit**

```bash
git add scripts src/time/geocode.ts src/time/geocode.test.ts public/cities.json package.json
git commit -m "feat(time): GeoNames city data and search"
```

---

### Task 14: Full verification

- [ ] **Step 1: Run the whole suite**

Run: `npm test`
Expected: all test files pass (about 50 tests), with no failures.

- [ ] **Step 2: Type-check and build**

Run: `npm run build`
Expected: no TypeScript errors; `dist/` is produced and contains `cities.json`.

- [ ] **Step 3: Cross-check one chart externally.** Pick a birth you know, such as your own or a family member's. Run it through `buildChart` with a one-off script, compare the four pillars and the first Luck Pillar with an established online calculator, and note any difference (most likely the Zi-hour convention or true-solar-time setting):

```bash
npx --yes tsx --eval "import {buildChart} from './src/engine/chart.ts'; const c = buildChart({gender:'male',date:{year:1990,month:5,day:15},time:{hour:14,minute:30},place:{name:'Beijing',lat:39.9,lng:116.4,timeZone:'Asia/Shanghai'},dayChangesAt:23,useSolarTime:true}); console.log(c.pillars.map(p=>p.pillar.stem+p.pillar.branch).join(' '), c.luck.pillars.slice(0,3).map(l=>l.pillar.stem+l.pillar.branch+'@'+l.startAge))"
```
Expected: `庚午 辛巳 庚辰 癸未 壬午@7 癸未@17 甲申@27`.

- [ ] **Step 4: Commit any fixes, then hand off to Plan 2 (UI)**
