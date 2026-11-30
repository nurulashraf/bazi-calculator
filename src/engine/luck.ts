import type { RawLuck } from './calendar';
import { branchAt, pillarAt, stemAt, stemIndex } from './tables';
import { tenGod, type TenGod } from './tenGods';
import type { Pillar, Stem } from './types';

export interface LuckPillar {
  pillar: Pillar;
  tenGod: TenGod;
  startYear: number;
  /** Exact date this period begins. */
  startDate: { year: number; month: number; day: number };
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
    startDate: { ...raw.startDate, year: raw.startDate.year + 10 * i },
    endYear: lp.startYear + 9,
    startAge: raw.startAge.years + 10 * i,
  }));
}

/** Index of the pillar with startDate <= now < next startDate; -1 if `now` is before the first pillar. */
export function currentLuckIndex(pillars: LuckPillar[], now: Date): number {
  const t = now.getTime();
  const at = (d: LuckPillar['startDate']) => Date.UTC(d.year, d.month - 1, d.day);
  return pillars.findIndex((p) => {
    const start = at(p.startDate);
    const end = at({ ...p.startDate, year: p.startDate.year + 10 });
    return t >= start && t < end;
  });
}

export type LuckPhase = 'before' | 'during' | 'after';

/** Whether `now` is before the first luck pillar, inside one, or past the end of the last. */
export function luckPhase(pillars: LuckPillar[], now: Date): LuckPhase {
  if (currentLuckIndex(pillars, now) >= 0) return 'during';
  const last = pillars[pillars.length - 1];
  if (!last) return 'before';
  const end = Date.UTC(last.startDate.year + 10, last.startDate.month - 1, last.startDate.day);
  return now.getTime() >= end ? 'after' : 'before';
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
