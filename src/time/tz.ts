import type { WallTime } from '../engine/types';

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

/** Offset of `timeZone` from UTC at the given instant, in minutes (e.g. +480 for UTC+8). */
export function tzOffsetMinutes(utcMs: number, timeZone: string): number {
  const parts = Object.fromEntries(
    formatterFor(timeZone).formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return Math.round((asUtc - utcMs) / 60000);
}

/** Wall time expressed as if it were UTC (used for arithmetic on wall times). */
export const wallToMs = (w: WallTime): number => Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute);

export type WallTimeKind = 'exact' | 'ambiguous' | 'gap';
export interface ResolvedInstant { utcMs: number; kind: WallTimeKind }

/** Throws RangeError unless `w` is a real calendar date/time (year 1900-2100). */
export function assertValidWallTime(w: WallTime): void {
  const { year, month, day, hour, minute } = w;
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new RangeError(`Invalid year ${year}: must be an integer from 1900 to 2100`);
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid month ${month}: must be 1-12`);
  }
  const dim = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (!Number.isInteger(day) || day < 1 || day > dim) {
    throw new RangeError(`Invalid day ${day}: ${year}-${month} has ${dim} days`);
  }
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new RangeError(`Invalid hour ${hour}: must be 0-23`);
  }
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new RangeError(`Invalid minute ${minute}: must be 0-59`);
  }
}

/**
 * Resolves a local wall time in an IANA zone to a UTC instant.
 * ambiguous (fall-back overlap) -> the EARLIER instant; gap (spring-forward) -> interpreted with the
 * offset in force before the transition (Temporal's 'compatible'), e.g. NY 02:30 -> 03:30 EDT.
 */
export function resolveWallTime(w: WallTime, timeZone: string): ResolvedInstant {
  assertValidWallTime(w);
  const guess = wallToMs(w);
  const before = tzOffsetMinutes(guess - 86400000, timeZone);
  const offsets = new Set([before, tzOffsetMinutes(guess, timeZone), tzOffsetMinutes(guess + 86400000, timeZone)]);
  const valid: number[] = [];
  for (const o of offsets) {
    const candidate = guess - o * 60000;
    if (tzOffsetMinutes(candidate, timeZone) === o) valid.push(candidate);
  }
  if (valid.length === 1) return { utcMs: valid[0], kind: 'exact' };
  if (valid.length > 1) return { utcMs: Math.min(...valid), kind: 'ambiguous' };
  return { utcMs: guess - before * 60000, kind: 'gap' };
}

/** Wall time at a fixed offset from UTC. */
export function utcToWall(utcMs: number, offsetMinutes: number): WallTime {
  const d = new Date(utcMs + offsetMinutes * 60000);
  return {
    year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
    hour: d.getUTCHours(), minute: d.getUTCMinutes(),
  };
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
}
