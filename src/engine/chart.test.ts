import { describe, it, expect } from 'vitest';
import { buildChart, type BirthInput } from './chart';
import { computeCalendar } from './calendar';
import { pillarText } from './tables';
import { resolveWallTime } from '../time/tz';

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
    expect(c.elements.metal).toBeCloseTo(3.3);
    expect(c.luck.pillars[0].startYear).toBe(1997);
    expect(c.luck.currentIndex).toBe(2);
    expect(c.luck.phase).toBe('during');
    expect(c.timeKnown).toBe(true);
    expect(c.interactions.length).toBe(2);
    expect(c.stars.length).toBe(1);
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
    expect(c.timeKnown).toBe(false);
    expect(c.solarDeltaMinutes).toBe(0);
    expect(c.solar).toEqual({ ...beijing.date, hour: 12, minute: 0 });
  });

  it('keeps the typed date for unknown time in a date-line zone', () => {
    const noon = { year: 2000, month: 1, day: 1, hour: 12, minute: 0 };
    const ref = computeCalendar({
      utcMs: resolveWallTime(noon, 'Pacific/Kiritimati').utcMs,
      solarWall: noon,
      gender: 'male',
      dayChangesAt: 23,
      hourKnown: false,
    });
    expect(pillarText(ref.pillars.day)).toBe('戊午');
    const c = buildChart({
      ...beijing,
      date: { year: 2000, month: 1, day: 1 },
      time: null,
      place: { name: 'Kiritimati', lat: 1.87, lng: -157.4, timeZone: 'Pacific/Kiritimati' },
    }, NOW);
    expect(c.timeKnown).toBe(false);
    expect(pillarText(c.pillars[2].pillar)).toBe('戊午');
    expect(c.solar).toEqual(noon);
    expect(c.solarDeltaMinutes).toBe(0);
  });

  it('reports luck phase "after" when past the last pillar', () => {
    const c = buildChart({ ...beijing, date: { year: 1900, month: 5, day: 15 } }, NOW);
    expect(c.luck.currentIndex).toBe(-1);
    expect(c.luck.phase).toBe('after');
  });

  it('flags nonexistent (spring-forward) clock times', () => {
    const c = buildChart({
      ...beijing,
      date: { year: 2021, month: 3, day: 14 },
      time: { hour: 2, minute: 30 },
      place: { name: 'New York', lat: 40.71, lng: -74.006, timeZone: 'America/New_York' },
    }, NOW);
    expect(c.clockKind).toBe('gap');
    expect(c.pillars.map((p) => pillarText(p.pillar)).join(' ')).toBe('辛丑 辛卯 辛酉 己丑');
  });

  it('dayChangesAt changes the day pillar at 23:30', () => {
    const at = (dayChangesAt: 0 | 23) =>
      pillarText(buildChart({ ...beijing, time: { hour: 23, minute: 30 }, useSolarTime: false, dayChangesAt }, NOW).pillars[2].pillar);
    expect(at(0)).toBe('庚辰');
    expect(at(23)).toBe('辛巳');
  });

  it('copies clock rather than aliasing it when solar time is off', () => {
    const c = buildChart({ ...beijing, useSolarTime: false }, NOW);
    expect(c.solar).not.toBe(c.clock);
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

  it('flags ambiguous DST clock times', () => {
    const c = buildChart({ ...beijing, date: { year: 1988, month: 9, day: 11 }, time: { hour: 1, minute: 30 } }, NOW);
    expect(c.clockKind).toBe('ambiguous');
    expect(buildChart(beijing, NOW).clockKind).toBe('exact');
  });

  it('rejects impossible dates', () => {
    expect(() => buildChart({ ...beijing, date: { year: 2023, month: 2, day: 30 } }, NOW)).toThrow(RangeError);
  });
});
