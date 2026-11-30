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
