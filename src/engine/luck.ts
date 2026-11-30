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
