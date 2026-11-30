import { CONTROLS, GENERATES, stemInfo } from './tables';
import type { Stem } from './types';

export const TEN_GODS = {
  比肩: 'Friend',
  劫财: 'Rob Wealth',
  食神: 'Eating God',
  伤官: 'Hurting Officer',
  偏财: 'Indirect Wealth',
  正财: 'Direct Wealth',
  七杀: 'Seven Killings',
  正官: 'Direct Officer',
  偏印: 'Indirect Resource',
  正印: 'Direct Resource',
} as const;

export type TenGod = keyof typeof TEN_GODS;

/** How `other` relates to the Day Master. */
export function tenGod(dayStem: Stem, other: Stem): TenGod {
  const dm = stemInfo(dayStem);
  const o = stemInfo(other);
  const same = dm.polarity === o.polarity;
  if (dm.element === o.element) return same ? '比肩' : '劫财';
  if (GENERATES[dm.element] === o.element) return same ? '食神' : '伤官';
  if (CONTROLS[dm.element] === o.element) return same ? '偏财' : '正财';
  if (CONTROLS[o.element] === dm.element) return same ? '七杀' : '正官';
  return same ? '偏印' : '正印';
}
