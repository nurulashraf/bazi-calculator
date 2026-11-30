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
