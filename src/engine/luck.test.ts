import { describe, it, expect } from 'vitest';
import { buildLuckPillars, yearPillar, monthPillars, annualPillars, currentLuckIndex, luckPhase } from './luck';
import { parsePillar, pillarText } from './tables';
import type { RawLuck } from './calendar';

const raw: RawLuck = {
  forward: true,
  startAge: { years: 7, months: 2, days: 20 },
  startDate: { year: 1997, month: 8, day: 4 },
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

  it('finds the current luck pillar by exact start date', () => {
    const lp = buildLuckPillars(raw, '庚');
    const at = (y: number, m: number, d: number) => currentLuckIndex(lp, new Date(Date.UTC(y, m - 1, d)));
    expect(at(1997, 3, 1)).toBe(-1);
    expect(at(1997, 9, 1)).toBe(0);
    expect(at(2007, 8, 3)).toBe(0);
    expect(at(2007, 8, 5)).toBe(1);
    expect(at(2026, 11, 30)).toBe(2);
  });

  it('reports the luck phase', () => {
    const lp = buildLuckPillars(raw, '庚');
    expect(luckPhase(lp, new Date(Date.UTC(1990, 0, 1)))).toBe('before');
    expect(luckPhase(lp, new Date(Date.UTC(2010, 0, 1)))).toBe('during');
    expect(luckPhase(lp, new Date(Date.UTC(2030, 0, 1)))).toBe('after');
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
