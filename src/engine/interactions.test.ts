import { describe, it, expect } from 'vitest';
import { findInteractions, INTERACTION_RANK, type Interaction, type LabelledPillar } from './interactions';
import { parsePillar } from './tables';

const items = (...gz: string[]): LabelledPillar[] =>
  gz.map((g, i) => ({ key: (['year', 'month', 'day', 'hour'] as const)[i], pillar: parsePillar(g) }));
const summary = (xs: Interaction[]) => xs.map((x) => `${x.type}:${x.chars}:${x.members.join(',')}`).sort();

describe('findInteractions', () => {
  it('finds six-combination and directional combination', () => {
    expect(summary(findInteractions(items('庚午', '辛巳', '庚辰', '癸未')))).toEqual([
      'directional:巳午未:year,month,hour',
      'sixCombine:午未:year,hour',
    ].sort());
  });

  it('sorts by strength, directional before six-combine', () => {
    const out = findInteractions(items('庚午', '辛巳', '庚辰', '癸未'));
    expect(out.map((x) => x.type)).toEqual(['directional', 'sixCombine']);
    const ranks = findInteractions(items('甲子', '己卯', '庚午', '甲申')).map((x) => INTERACTION_RANK[x.type]);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  it('finds stem and branch relations', () => {
    expect(summary(findInteractions(items('甲子', '己卯', '庚午', '甲申')))).toEqual([
      'clash:子午:year,day',
      'destruction:卯午:month,day',
      'halfHarmony:申子:year,hour',
      'punishment:子卯:year,month',
      'stemClash:庚甲:day,hour',
      'stemClash:甲庚:year,day',
      'stemCombine:己甲:month,hour',
      'stemCombine:甲己:year,month',
    ].sort());
  });

  it('finds full three-harmony and self-punishment', () => {
    const s = summary(findInteractions(items('甲申', '丙子', '戊辰', '庚辰')));
    expect(s).toContain('threeHarmony:申子辰:year,month,day,hour');
    expect(s).toContain('punishment:辰辰:day,hour');
  });

  it('attaches the transformed element to combinations', () => {
    const six = findInteractions(items('庚午', '辛巳', '庚辰', '癸未')).find((x) => x.type === 'sixCombine');
    expect(six?.element).toBe('earth');
  });
});
