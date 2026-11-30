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
});
