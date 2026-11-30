import { describe, it, expect } from 'vitest';
import { encodeInput, decodeInput } from './url';
import type { BirthInput } from '../engine/chart';

const full: BirthInput = {
  name: 'Mei Lin',
  gender: 'female',
  date: { year: 1990, month: 5, day: 15 },
  time: { hour: 4, minute: 5 },
  place: { name: 'São Paulo', lat: -23.55, lng: -46.64, timeZone: 'America/Sao_Paulo' },
  dayChangesAt: 0,
  useSolarTime: true,
};

describe('share url', () => {
  it('round-trips a full input', () => {
    expect(decodeInput(encodeInput(full))).toEqual(full);
  });

  it('round-trips unknown time and no name', () => {
    const minimal: BirthInput = { ...full, name: undefined, time: null, dayChangesAt: 23, useSolarTime: false };
    const qs = encodeInput(minimal);
    expect(qs).not.toMatch(/(^|&)t=/);
    expect(qs).not.toMatch(/(^|&)n=/);
    expect(decodeInput(qs)).toEqual(minimal);
  });

  it('rejects malformed input', () => {
    expect(decodeInput('')).toBeNull();
    expect(decodeInput('g=x&d=1990-05-15&la=1&lo=1&tz=UTC&p=X')).toBeNull();
    expect(decodeInput(encodeInput(full).replace('America%2FSao_Paulo', 'Not%2FAZone'))).toBeNull();
    expect(decodeInput(encodeInput(full).replace('1990-05-15', '1990-13-40'))).toBeNull();
    expect(decodeInput(encodeInput(full).replace('1990-05-15', '1850-05-15'))).toBeNull();
  });

  const base = 'g=m&d=1990-05-15&p=X&la=1&lo=1&tz=UTC';

  it('rejects non-strict numbers, out-of-range values and bad times', () => {
    expect(decodeInput(base)).not.toBeNull();
    const bad = [
      'g=m&d=1990-05-15&p=X&la=&lo=1&tz=UTC',
      'g=m&d=1990-05-15&p=X&la=1&lo=%20&tz=UTC',
      'g=m&d=1990-05-15&p=X&la=0x10&lo=1&tz=UTC',
      'g=m&d=1990-05-15&p=X&la=91&lo=1&tz=UTC',
      'g=m&d=1990-05-15&p=X&la=1&lo=181&tz=UTC',
      `${base}&t=24:00`,
      `${base}&t=`,
    ];
    for (const qs of bad) expect(decodeInput(qs), qs).toBeNull();
  });

  it('uses the first value of repeated params', () => {
    const d = decodeInput('g=m&g=f&d=1990-05-15&p=A&p=B&la=1&lo=1&tz=UTC');
    expect(d?.gender).toBe('male');
    expect(d?.place.name).toBe('A');
  });

  it('truncates long names and places', () => {
    const d = decodeInput(`${base}&n=${'x'.repeat(200)}`);
    expect(d?.name).toHaveLength(80);
    const e = decodeInput(base.replace('p=X', `p=${'y'.repeat(300)}`));
    expect(e?.place.name).toHaveLength(120);
  });

  it('strips control characters and bidi overrides, and drops empty names', () => {
    const d = decodeInput(`${base}&n=${encodeURIComponent('A\u202Eb\u0007c')}`);
    expect(d?.name).toBe('Abc');
    expect(decodeInput(`${base}&n=${encodeURIComponent(' \u0007 ')}`)?.name).toBeUndefined();
  });

  it('round-trips reserved characters in the name', () => {
    const i: BirthInput = { ...full, name: 'a&b=c+d %' };
    expect(decodeInput(encodeInput(i))?.name).toBe('a&b=c+d %');
  });
});
