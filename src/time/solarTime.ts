import type { WallTime } from '../engine/types';
import { utcToWall } from './tz';

/** Equation of time in minutes (apparent − mean solar time), NOAA approximation (±~0.5 min).
 * Uses the UTC hour for the fractional day; error < 0.3 min. */
export function equationOfTimeMinutes(utcMs: number): number {
  const d = new Date(utcMs);
  const y = d.getUTCFullYear();
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dayOfYear = Math.floor((utcMs - Date.UTC(y, 0, 1)) / 86400000) + 1;
  const hour = d.getUTCHours() + d.getUTCMinutes() / 60;
  const g = ((2 * Math.PI) / (leap ? 366 : 365)) * (dayOfYear - 1 + (hour - 12) / 24);
  return 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
}

/** Local apparent (true) solar time: UTC + 4 min per degree of longitude + equation of time. */
export function trueSolarTime(utcMs: number, longitude: number): WallTime {
  const offset = longitude * 4 + equationOfTimeMinutes(utcMs);
  return utcToWall(utcMs, offset);
}
