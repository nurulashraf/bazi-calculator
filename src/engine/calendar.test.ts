import { describe, it, expect } from 'vitest';
import { computeCalendar, type CalendarInput } from './calendar';
import { pillarText } from './tables';
import type { NatalPillars } from './types';

const text = (p: NatalPillars) =>
  [p.year, p.month, p.day, p.hour].map((x) => (x ? pillarText(x) : '—')).join(' ');

const base: CalendarInput = {
  utcMs: Date.UTC(1990, 4, 15, 6, 30), // 14:30 CST (UTC+8), the frame lunar-javascript uses for solar terms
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
    expect(male.startDate).toEqual({ year: 1997, month: 8, day: 5 });

    const female = computeCalendar({ ...base, gender: 'female' }).luck;
    expect(female.forward).toBe(false);
    expect(pillarText(female.pillars[0].pillar)).toBe('庚辰');
  });
});
