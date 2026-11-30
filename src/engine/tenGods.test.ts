import { describe, it, expect } from 'vitest';
import { tenGod, TEN_GODS } from './tenGods';
import { STEM_CHARS } from './types';

describe('tenGod', () => {
  it('maps every stem relative to a 庚 Day Master', () => {
    expect(STEM_CHARS.map((s) => tenGod('庚', s))).toEqual([
      '偏财', '正财', '七杀', '正官', '偏印', '正印', '比肩', '劫财', '食神', '伤官',
    ]);
  });

  it('has English names', () => {
    expect(TEN_GODS['七杀']).toBe('Seven Killings');
  });
});
