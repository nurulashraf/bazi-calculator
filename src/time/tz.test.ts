import { describe, it, expect } from 'vitest';
import { tzOffsetMinutes, resolveWallTime, utcToWall } from './tz';

describe('tz', () => {
  it('knows historical offsets', () => {
    // China observed DST 1986-1991 → UTC+9 in May 1990
    expect(tzOffsetMinutes(Date.UTC(1990, 4, 15, 5, 30), 'Asia/Shanghai')).toBe(540);
    // Malaysia was UTC+7:30 before 1982
    expect(tzOffsetMinutes(Date.UTC(1980, 0, 1), 'Asia/Kuala_Lumpur')).toBe(450);
    expect(tzOffsetMinutes(Date.UTC(1990, 0, 1), 'Asia/Kuala_Lumpur')).toBe(480);
  });

  const wt = (year: number, month: number, day: number, hour: number, minute: number) =>
    ({ year, month, day, hour, minute });
  const cases: [string, ReturnType<typeof wt>, string, string, string][] = [
    ['Beijing 1990 (DST)', wt(1990, 5, 15, 14, 30), 'Asia/Shanghai', '1990-05-15T05:30:00.000Z', 'exact'],
    ['NY winter', wt(2024, 2, 4, 4, 0), 'America/New_York', '2024-02-04T09:00:00.000Z', 'exact'],
    ['NY gap', wt(2021, 3, 14, 2, 30), 'America/New_York', '2021-03-14T07:30:00.000Z', 'gap'],
    ['Berlin gap', wt(2021, 3, 28, 2, 30), 'Europe/Berlin', '2021-03-28T01:30:00.000Z', 'gap'],
    ['NY overlap', wt(2021, 11, 7, 1, 30), 'America/New_York', '2021-11-07T05:30:00.000Z', 'ambiguous'],
    ['Berlin overlap', wt(2021, 10, 31, 2, 30), 'Europe/Berlin', '2021-10-31T00:30:00.000Z', 'ambiguous'],
    ['Shanghai 1988 overlap', wt(1988, 9, 11, 1, 30), 'Asia/Shanghai', '1988-09-10T16:30:00.000Z', 'ambiguous'],
  ];
  it.each(cases)('resolves wall time: %s', (_n, w, zone, iso, kind) => {
    const r = resolveWallTime(w, zone);
    expect(new Date(r.utcMs).toISOString()).toBe(iso);
    expect(r.kind).toBe(kind);
  });

  it('rejects invalid wall times', () => {
    expect(() => resolveWallTime(wt(1850, 1, 1, 0, 0), 'UTC')).toThrow(RangeError);
    expect(() => resolveWallTime(wt(2023, 2, 30, 0, 0), 'UTC')).toThrow(RangeError);
    expect(() => resolveWallTime(wt(2023, 2, 1, 24, 0), 'UTC')).toThrow(RangeError);
  });

  it('converts UTC to wall time at a fixed offset', () => {
    expect(utcToWall(Date.UTC(2024, 1, 4, 20, 15), 480))
      .toEqual({ year: 2024, month: 2, day: 5, hour: 4, minute: 15 });
  });
});
