import { CONTROLS, GENERATES, hiddenStems, pillarEntries, stemInfo } from './tables';
import { ELEMENTS } from './types';
import type { Element, NatalPillars, Stem } from './types';

export type StrengthVerdict = 'strong' | 'balanced' | 'weak';

export interface StrengthAssessment {
  score: number; // 0–100, 50 = balanced
  verdict: StrengthVerdict;
  favourable: Element[];
  unfavourable: Element[];
  /**
   * True when score < 10 or score > 90. Such a chart may be a "follow" chart (从格), where the
   * normal favourable-element logic can invert; treat `favourable` with caution.
   */
  extreme: boolean;
}

const producerOf = (e: Element): Element => ELEMENTS.find((x) => GENERATES[x] === e)!;
const controllerOf = (e: Element): Element => ELEMENTS.find((x) => CONTROLS[x] === e)!;

/**
 * How supported the Day Master is, from 0 (no support) to 100 (fully supported).
 * "Support" = same element as the Day Master, or the element that produces it.
 */
export function scoreDayMasterStrength(p: NatalPillars): number {
  const dm = stemInfo(p.day.stem).element;
  const resource = producerOf(dm);
  const supports = (s: Stem) => {
    const e = stemInfo(s).element;
    return e === dm || e === resource;
  };
  let support = 0;
  let total = 0;
  for (const [key, pillar] of pillarEntries(p)) {
    if (key !== 'day') {
      total += 1;
      if (supports(pillar.stem)) support += 1;
    }
    const factor = key === 'month' ? 3 : 1; // 月令: the month branch dominates
    for (const h of hiddenStems(pillar.branch)) {
      total += h.weight * factor;
      if (supports(h.stem)) support += h.weight * factor;
    }
  }
  return total === 0 ? 50 : (100 * support) / total;
}

export function assessStrength(p: NatalPillars): StrengthAssessment {
  const score = scoreDayMasterStrength(p);
  const verdict: StrengthVerdict = score >= 55 ? 'strong' : score <= 45 ? 'weak' : 'balanced';
  const dm = stemInfo(p.day.stem).element;
  const support = [dm, producerOf(dm)];
  const drain = [GENERATES[dm], CONTROLS[dm], controllerOf(dm)]; // output, wealth, officer
  const leansStrong = score >= 50;
  return {
    score,
    verdict,
    favourable: leansStrong ? drain : support,
    unfavourable: leansStrong ? support : drain,
    extreme: score < 10 || score > 90,
  };
}
