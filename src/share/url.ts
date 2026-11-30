import type { BirthInput } from '../engine/chart';
import { isValidTimeZone } from '../time/tz';

const pad = (n: number) => String(n).padStart(2, '0');

const num = (s: string | null) => (s !== null && /^-?\d{1,3}(\.\d+)?$/.test(s) ? Number(s) : NaN);

/** Strips control characters and bidi overrides/isolates, trims, and truncates to `max` code points. */
const clean = (s: string, max: number) =>
  [...s.replace(/\p{Cc}/gu, '').replace(/[‪-‮⁦-⁩]/g, '').trim()].slice(0, max).join('');

export function encodeInput(i: BirthInput): string {
  const q = new URLSearchParams();
  if (i.name) q.set('n', i.name);
  q.set('g', i.gender === 'male' ? 'm' : 'f');
  q.set('d', `${i.date.year}-${pad(i.date.month)}-${pad(i.date.day)}`);
  if (i.time) q.set('t', `${pad(i.time.hour)}:${pad(i.time.minute)}`);
  q.set('p', i.place.name);
  q.set('la', String(i.place.lat));
  q.set('lo', String(i.place.lng));
  q.set('tz', i.place.timeZone);
  q.set('zc', String(i.dayChangesAt));
  q.set('st', i.useSolarTime ? '1' : '0');
  return q.toString();
}

/**
 * Decodes a share-link query string.
 * - Returns null for incomplete or invalid input.
 * - `zc` defaults to 23 unless it is exactly '0'.
 * - `st` defaults to true unless it is exactly '0'.
 * - For repeated params the first value wins.
 * - Name and place are sanitised (control/bidi characters removed, trimmed) and truncated to 80 / 120 code points.
 */
export function decodeInput(qs: string): BirthInput | null {
  const q = new URLSearchParams(qs);
  const g = q.get('g');
  const d = q.get('d')?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const t = q.get('t');
  const tm = t?.match(/^(\d{2}):(\d{2})$/);
  const lat = num(q.get('la'));
  const lng = num(q.get('lo'));
  const tz = q.get('tz');
  const place = q.get('p');

  if ((g !== 'm' && g !== 'f') || !d || !tz || place === null) return null;
  if (t !== null && !tm) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || !isValidTimeZone(tz)) return null;

  const [year, month, day] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  if (year < 1900 || year > 2100) return null;

  const time = tm ? { hour: Number(tm[1]), minute: Number(tm[2]) } : null;
  if (time && (time.hour > 23 || time.minute > 59)) return null;

  const name = clean(q.get('n') ?? '', 80);
  return {
    name: name || undefined,
    gender: g === 'm' ? 'male' : 'female',
    date: { year, month, day },
    time,
    place: { name: clean(place, 120), lat, lng, timeZone: tz },
    dayChangesAt: q.get('zc') === '0' ? 0 : 23,
    useSolarTime: q.get('st') !== '0',
  };
}
