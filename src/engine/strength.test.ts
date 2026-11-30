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

  it('flags extreme scores as possible follow charts', () => {
    expect(assessStrength(strong).extreme).toBe(false);
    const extremeChart = { year: parsePillar('辛酉'), month: parsePillar('辛酉'), day: parsePillar('庚申'), hour: parsePillar('辛酉') };
    expect(scoreDayMasterStrength(extremeChart)).toBeGreaterThan(90);
    expect(assessStrength(extremeChart).extreme).toBe(true);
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
