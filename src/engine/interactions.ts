import { branchIndex } from './tables';
import type { Branch, Element, Pillar, PillarKey, Stem } from './types';

export type InteractionType =
  | 'stemCombine' | 'stemClash'
  | 'sixCombine' | 'threeHarmony' | 'halfHarmony' | 'directional'
  | 'clash' | 'harm' | 'punishment' | 'destruction';

export const INTERACTION_LABELS: Record<InteractionType, { zh: string; en: string }> = {
  stemCombine: { zh: '天干合', en: 'Stem Combination' },
  stemClash: { zh: '天干冲', en: 'Stem Clash' },
  sixCombine: { zh: '六合', en: 'Six Combination' },
  threeHarmony: { zh: '三合', en: 'Three Harmony' },
  halfHarmony: { zh: '半合', en: 'Half Harmony' },
  directional: { zh: '三会', en: 'Directional Combination' },
  clash: { zh: '冲', en: 'Clash' },
  harm: { zh: '害', en: 'Harm' },
  punishment: { zh: '刑', en: 'Punishment' },
  destruction: { zh: '破', en: 'Destruction' },
};

/** Where a pillar comes from: a natal pillar, or the luck / annual pillar. */
export type InteractionSource = PillarKey | 'luck' | 'annual';

/** A pillar tagged with where it comes from. */
export interface LabelledPillar {
  key: InteractionSource;
  pillar: Pillar;
}

export interface Interaction {
  type: InteractionType;
  /** Keys of the participating pillars, in input order. */
  members: InteractionSource[];
  /** The characters involved, e.g. '子午'. */
  chars: string;
  element?: Element;
}

/** Strength order for sorting results: lower = stronger. */
export const INTERACTION_RANK: Record<InteractionType, number> = {
  directional: 0, threeHarmony: 1, sixCombine: 2, halfHarmony: 3, stemCombine: 4,
  clash: 5, stemClash: 6, punishment: 7, harm: 8, destruction: 9,
};

const STEM_COMBOS: [Stem, Stem, Element][] = [
  ['甲', '己', 'earth'], ['乙', '庚', 'metal'], ['丙', '辛', 'water'], ['丁', '壬', 'wood'], ['戊', '癸', 'fire'],
];
const STEM_CLASHES: [Stem, Stem][] = [['甲', '庚'], ['乙', '辛'], ['丙', '壬'], ['丁', '癸']];
const SIX_COMBOS: [Branch, Branch, Element][] = [
  ['子', '丑', 'earth'], ['寅', '亥', 'wood'], ['卯', '戌', 'fire'],
  ['辰', '酉', 'metal'], ['巳', '申', 'water'], ['午', '未', 'earth'],
];
const HARMS: [Branch, Branch][] = [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']];
const DESTRUCTIONS: [Branch, Branch][] = [['子', '酉'], ['卯', '午'], ['辰', '丑'], ['未', '戌'], ['寅', '亥'], ['巳', '申']];
const PUNISHMENTS: [Branch, Branch][] = [
  ['寅', '巳'], ['巳', '申'], ['申', '寅'], // 无恩之刑
  ['丑', '戌'], ['戌', '未'], ['未', '丑'], // 恃势之刑
  ['子', '卯'], // 无礼之刑
];
const SELF_PUNISH: Branch[] = ['辰', '午', '酉', '亥'];
/** Three Harmony frames; the middle branch is the cardinal one required for a half harmony. */
const HARMONY_FRAMES: [Branch[], Element][] = [
  [['申', '子', '辰'], 'water'], [['亥', '卯', '未'], 'wood'],
  [['寅', '午', '戌'], 'fire'], [['巳', '酉', '丑'], 'metal'],
];
const DIRECTIONAL_FRAMES: [Branch[], Element][] = [
  [['寅', '卯', '辰'], 'wood'], [['巳', '午', '未'], 'fire'],
  [['申', '酉', '戌'], 'metal'], [['亥', '子', '丑'], 'water'],
];

const isPair = <T>(a: T, b: T, [x, y]: readonly [T, T, ...unknown[]]) => (a === x && b === y) || (a === y && b === x);

export function findInteractions(items: LabelledPillar[]): Interaction[] {
  const out: Interaction[] = [];

  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      const members = [a.key, b.key];
      const sa = a.pillar.stem, sb = b.pillar.stem;
      const ba = a.pillar.branch, bb = b.pillar.branch;

      const stemCombo = STEM_COMBOS.find((c) => isPair(sa, sb, c));
      if (stemCombo) out.push({ type: 'stemCombine', members, chars: sa + sb, element: stemCombo[2] });
      if (STEM_CLASHES.some((c) => isPair(sa, sb, c))) out.push({ type: 'stemClash', members, chars: sa + sb });

      const chars = ba + bb;
      const six = SIX_COMBOS.find((c) => isPair(ba, bb, c));
      if (six) out.push({ type: 'sixCombine', members, chars, element: six[2] });
      if (Math.abs(branchIndex(ba) - branchIndex(bb)) === 6) out.push({ type: 'clash', members, chars });
      if (HARMS.some((c) => isPair(ba, bb, c))) out.push({ type: 'harm', members, chars });
      if (DESTRUCTIONS.some((c) => isPair(ba, bb, c))) out.push({ type: 'destruction', members, chars });
      if (PUNISHMENTS.some((c) => isPair(ba, bb, c)) || (ba === bb && SELF_PUNISH.includes(ba))) {
        out.push({ type: 'punishment', members, chars });
      }
    }
  }

  const present = new Set(items.map((x) => x.pillar.branch));
  const membersOf = (frame: Branch[]) => items.filter((x) => frame.includes(x.pillar.branch)).map((x) => x.key);

  for (const [frame, element] of HARMONY_FRAMES) {
    const have = frame.filter((b) => present.has(b));
    if (have.length === 3) {
      out.push({ type: 'threeHarmony', members: membersOf(frame), chars: frame.join(''), element });
    } else if (have.length === 2 && have.includes(frame[1])) {
      out.push({ type: 'halfHarmony', members: membersOf(have), chars: have.join(''), element });
    }
  }
  for (const [frame, element] of DIRECTIONAL_FRAMES) {
    if (frame.every((b) => present.has(b))) {
      out.push({ type: 'directional', members: membersOf(frame), chars: frame.join(''), element });
    }
  }

  return out.sort((a, b) => INTERACTION_RANK[a.type] - INTERACTION_RANK[b.type]); // stable: ties keep input order
}
