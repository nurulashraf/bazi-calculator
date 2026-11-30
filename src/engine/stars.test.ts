import { describe, it, expect } from 'vitest';
import { findStars, STARS } from './stars';
import { parsePillar } from './tables';

const hits = (y: string, m: string, d: string, h: string | null) =>
  findStars({ year: parsePillar(y), month: parsePillar(m), day: parsePillar(d), hour: h ? parsePillar(h) : null })
    .map((s) => `${s.id}:${s.pillar}`).sort();

describe('findStars', () => {
  it('finds stars for the reference chart', () => {
    expect(hits('庚午', '辛巳', '庚辰', '癸未')).toEqual(['canopy:day', 'generalStar:year', 'nobleman:hour']);
  });

  it('marks void branches', () => {
    const s = hits('壬戌', '甲寅', '甲子', '乙亥');
    expect(s).toContain('kongWang:year');
    expect(s).toContain('kongWang:hour');
  });

  it('skips the hour pillar when unknown', () => {
    expect(hits('庚午', '辛巳', '庚辰', null)).toEqual(['canopy:day', 'generalStar:year']);
  });

  it('labels every star', () => {
    expect(STARS.nobleman).toEqual({ zh: '天乙贵人', en: 'Nobleman' });
  });
});
