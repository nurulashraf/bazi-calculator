import { hiddenStems, pillarEntries, stemInfo } from './tables';
import { ELEMENTS } from './types';
import type { Element, NatalPillars } from './types';

export type ElementTally = Record<Element, number>;

const emptyTally = (): ElementTally => ({ wood: 0, fire: 0, earth: 0, metal: 0, water: 0 });

/** Visible stems count 1 each; hidden stems count by their weight (main qi heaviest). */
export function elementBalance(p: NatalPillars): ElementTally {
  const tally = emptyTally();
  for (const [, pillar] of pillarEntries(p)) {
    tally[stemInfo(pillar.stem).element] += 1;
    for (const h of hiddenStems(pillar.branch)) tally[stemInfo(h.stem).element] += h.weight;
  }
  return tally;
}

export function toPercentages(t: ElementTally): ElementTally {
  const total = ELEMENTS.reduce((sum, e) => sum + t[e], 0);
  const out = emptyTally();
  for (const e of ELEMENTS) out[e] = total === 0 ? 0 : (t[e] / total) * 100;
  return out;
}
