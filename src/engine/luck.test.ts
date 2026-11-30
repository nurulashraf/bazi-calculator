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
