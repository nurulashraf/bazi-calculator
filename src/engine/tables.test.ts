import { describe, it, expect } from 'vitest';
import {
  parsePillar, pillarText, sixtyIndex, pillarAt, naYin, hiddenStems,
  stemInfo, branchInfo, voidBranches, pillarEntries,
} from './tables';

describe('tables', () => {
  it('parses and prints pillars', () => {
    expect(parsePillar('庚午')).toEqual({ stem: '庚', branch: '午' });
    expect(pillarText({ stem: '甲', branch: '子' })).toBe('甲子');
    expect(() => parsePillar('xy')).toThrow();
    expect(() => parsePillar('甲子丑')).toThrow();
  });

  it('maps pillars to and from the 60-cycle', () => {
    expect(sixtyIndex(parsePillar('甲子'))).toBe(0);
    expect(sixtyIndex(parsePillar('庚午'))).toBe(6);
    expect(sixtyIndex(parsePillar('癸亥'))).toBe(59);
    expect(pillarText(pillarAt(36))).toBe('庚子');
    expect(pillarText(pillarAt(-1))).toBe('癸亥');
    expect(() => sixtyIndex({ stem: '甲', branch: '丑' })).toThrow();
  });

  it('looks up Na Yin', () => {
    expect(naYin(parsePillar('庚午')).zh).toBe('路旁土');
    expect(naYin(parsePillar('甲子')).zh).toBe('海中金');
    expect(naYin(parsePillar('癸亥')).element).toBe('water');
  });

  it('lists hidden stems with weights, main qi first', () => {
    expect(hiddenStems('巳')).toEqual([
      { stem: '丙', weight: 0.6 }, { stem: '庚', weight: 0.3 }, { stem: '戊', weight: 0.1 },
    ]);
    expect(hiddenStems('午')).toEqual([{ stem: '丁', weight: 0.7 }, { stem: '己', weight: 0.3 }]);
    expect(hiddenStems('子')).toEqual([{ stem: '癸', weight: 1 }]);
  });

  it('describes stems and branches', () => {
    expect(stemInfo('甲')).toMatchObject({ pinyin: 'Jiǎ', element: 'wood', polarity: 'yang' });
    expect(branchInfo('午')).toMatchObject({ animal: 'Horse', element: 'fire' });
  });

  it('finds the void (空亡) branches of a day pillar', () => {
    expect(voidBranches(parsePillar('庚辰'))).toEqual(['申', '酉']);
    expect(voidBranches(parsePillar('甲子'))).toEqual(['戌', '亥']);
  });

  it('lists present pillars in year→hour order', () => {
    const p = parsePillar('甲子');
    expect(pillarEntries({ year: p, month: p, day: p, hour: null }).map(([k]) => k))
      .toEqual(['year', 'month', 'day']);
  });

  it('round-trips pillarAt and sixtyIndex for all 60', () => {
    for (let i = 0; i < 60; i++) expect(sixtyIndex(pillarAt(i))).toBe(i);
  });

  it('void branches never appear in their own ten-day group', () => {
    for (let i = 0; i < 60; i++) {
      const xunStart = i - (i % 10);
      const group = Array.from({ length: 10 }, (_, k) => pillarAt(xunStart + k).branch);
      for (const v of voidBranches(pillarAt(i))) expect(group).not.toContain(v);
    }
  });
});
