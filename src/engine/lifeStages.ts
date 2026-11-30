import { branchIndex, stemInfo } from './tables';
import type { Branch, Stem } from './types';

export const LIFE_STAGES = [
  { zh: '长生', en: 'Growth' },
  { zh: '沐浴', en: 'Bath' },
  { zh: '冠带', en: 'Crowning' },
  { zh: '临官', en: 'Coming of Age' },
  { zh: '帝旺', en: 'Peak' },
  { zh: '衰', en: 'Decline' },
  { zh: '病', en: 'Sickness' },
  { zh: '死', en: 'Death' },
  { zh: '墓', en: 'Tomb' },
  { zh: '绝', en: 'Extinction' },
  { zh: '胎', en: 'Conception' },
  { zh: '养', en: 'Nurture' },
] as const;

export type LifeStage = (typeof LIFE_STAGES)[number];

/** Branch where each stem is "born" (长生). Yang stems advance, yin stems retreat. */
const GROWTH_BRANCH: Record<Stem, Branch> = {
  甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅', 己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯',
};

export function lifeStage(stem: Stem, branch: Branch): LifeStage {
  const start = branchIndex(GROWTH_BRANCH[stem]);
  const b = branchIndex(branch);
  const step = stemInfo(stem).polarity === 'yang' ? b - start : start - b;
  return LIFE_STAGES[((step % 12) + 12) % 12];
}
