import { describe, it, expect } from 'vitest';
import { findStars, STARS, FRAME_OF, GROUP_STARS, type StarId } from './stars';
import { BRANCHES, parsePillar, pillarAt } from './tables';

const hits = (y: string, m: string, d: string, h: string | null) =>
  findStars({ year: parsePillar(y), month: parsePillar(m), day: parsePillar(d), hour: h ? parsePillar(h) : null })
    .map((s) => `${s.id}:${s.pillar}`).sort();

describe('findStars', () => {
  it('finds stars for the reference chart', () => {
    expect(hits('庚午', '辛巳', '庚辰', '癸未')).toEqual(['nobleman:hour']);
  });

  it('marks void branches', () => {
    const s = hits('壬戌', '甲寅', '甲子', '乙亥');
    expect(s).toContain('kongWang:year');
    expect(s).toContain('kongWang:hour');
  });

  it('skips the hour pillar when unknown', () => {
    expect(hits('庚午', '辛巳', '庚辰', null)).toEqual([]);
  });

  it('never marks a group star on the pillar it was looked up from', () => {
    const groupIds = ['peachBlossom', 'travellingHorse', 'canopy', 'generalStar'] as const;
    for (let bi = 0; bi < 12; bi++) {
      for (let ci = 0; ci < 12; ci++) {
        const year = pillarAt(bi);
        const day = pillarAt(ci);
        const found = findStars({ year, month: pillarAt(bi), day, hour: null });
        const has = (id: StarId, pillar: string) => found.some((s) => s.id === id && s.pillar === pillar);
        for (const id of groupIds) {
          // Year can only be marked by the day branch's frame, and the day only by the year branch's frame.
          expect(has(id, 'year')).toBe(GROUP_STARS[id][FRAME_OF[day.branch]] === year.branch);
          expect(has(id, 'day')).toBe(GROUP_STARS[id][FRAME_OF[year.branch]] === day.branch);
        }
      }
    }
    expect(BRANCHES).toHaveLength(12);
  });

  it('marks group stars on other pillars', () => {
    expect(hits('壬申', '丙寅', '甲午', '乙酉')).toContain('peachBlossom:hour');
    expect(hits('丁丑', '壬申', '甲午', null)).toContain('travellingHorse:month');
    expect(hits('乙亥', '丙寅', '己未', null)).toContain('canopy:day');
    expect(hits('辛酉', '丙寅', '乙巳', null)).toContain('generalStar:year');
  });

  it('finds stem-keyed and branch-keyed stars', () => {
    expect(hits('壬寅', '乙巳', '甲子', null)).toContain('academic:month');
    expect(hits('壬申', '丙寅', '庚辰', null)).toContain('prosperity:year');
    expect(hits('壬寅', '甲午', '丙子', null)).toContain('goatBlade:month');
    const s = hits('甲子', '丁卯', '丙寅', '辛酉');
    expect(s).toContain('redPhoenix:month');
    expect(s).toContain('heavenlyJoy:hour');
  });

  it('labels every star', () => {
    expect(STARS.nobleman).toEqual({ zh: '天乙贵人', en: 'Nobleman' });
  });
});
