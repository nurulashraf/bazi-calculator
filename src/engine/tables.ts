import { BRANCH_CHARS, STEM_CHARS } from './types';
import type { Branch, Element, NatalPillars, Pillar, PillarKey, Polarity, Stem } from './types';

export interface StemInfo { char: Stem; pinyin: string; element: Element; polarity: Polarity }
export interface BranchInfo {
  char: Branch; pinyin: string; animal: string; element: Element;
  /**
   * Positional yin/yang (子 = yang). For Ten Gods use the branch's main hidden stem (`hiddenStems(b)[0]`),
   * whose polarity is reversed for 子, 巳, 午 and 亥.
   */
  polarity: Polarity;
}
export interface NaYin { zh: string; en: string; element: Element }
export interface HiddenStem { stem: Stem; weight: number }

export const STEMS: readonly StemInfo[] = [
  { char: '甲', pinyin: 'Jiǎ', element: 'wood', polarity: 'yang' },
  { char: '乙', pinyin: 'Yǐ', element: 'wood', polarity: 'yin' },
  { char: '丙', pinyin: 'Bǐng', element: 'fire', polarity: 'yang' },
  { char: '丁', pinyin: 'Dīng', element: 'fire', polarity: 'yin' },
  { char: '戊', pinyin: 'Wù', element: 'earth', polarity: 'yang' },
  { char: '己', pinyin: 'Jǐ', element: 'earth', polarity: 'yin' },
  { char: '庚', pinyin: 'Gēng', element: 'metal', polarity: 'yang' },
  { char: '辛', pinyin: 'Xīn', element: 'metal', polarity: 'yin' },
  { char: '壬', pinyin: 'Rén', element: 'water', polarity: 'yang' },
  { char: '癸', pinyin: 'Guǐ', element: 'water', polarity: 'yin' },
];

export const BRANCHES: readonly BranchInfo[] = [
  { char: '子', pinyin: 'Zǐ', animal: 'Rat', element: 'water', polarity: 'yang' },
  { char: '丑', pinyin: 'Chǒu', animal: 'Ox', element: 'earth', polarity: 'yin' },
  { char: '寅', pinyin: 'Yín', animal: 'Tiger', element: 'wood', polarity: 'yang' },
  { char: '卯', pinyin: 'Mǎo', animal: 'Rabbit', element: 'wood', polarity: 'yin' },
  { char: '辰', pinyin: 'Chén', animal: 'Dragon', element: 'earth', polarity: 'yang' },
  { char: '巳', pinyin: 'Sì', animal: 'Snake', element: 'fire', polarity: 'yin' },
  { char: '午', pinyin: 'Wǔ', animal: 'Horse', element: 'fire', polarity: 'yang' },
  { char: '未', pinyin: 'Wèi', animal: 'Goat', element: 'earth', polarity: 'yin' },
  { char: '申', pinyin: 'Shēn', animal: 'Monkey', element: 'metal', polarity: 'yang' },
  { char: '酉', pinyin: 'Yǒu', animal: 'Rooster', element: 'metal', polarity: 'yin' },
  { char: '戌', pinyin: 'Xū', animal: 'Dog', element: 'earth', polarity: 'yang' },
  { char: '亥', pinyin: 'Hài', animal: 'Pig', element: 'water', polarity: 'yin' },
];

/** Hidden stems (藏干), main qi first. */
const HIDDEN: Record<Branch, Stem[]> = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'],
  辰: ['戊', '乙', '癸'], 巳: ['丙', '庚', '戊'], 午: ['丁', '己'], 未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
};
const HIDDEN_WEIGHTS: Record<number, number[]> = { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.3, 0.1] };

/** Na Yin (纳音), one entry per pair of the 60-cycle. */
const NA_YIN: readonly NaYin[] = [
  { zh: '海中金', en: 'Sea Metal', element: 'metal' },
  { zh: '炉中火', en: 'Furnace Fire', element: 'fire' },
  { zh: '大林木', en: 'Forest Wood', element: 'wood' },
  { zh: '路旁土', en: 'Roadside Earth', element: 'earth' },
  { zh: '剑锋金', en: 'Sword Metal', element: 'metal' },
  { zh: '山头火', en: 'Mountain Fire', element: 'fire' },
  { zh: '涧下水', en: 'Stream Water', element: 'water' },
  { zh: '城头土', en: 'City Wall Earth', element: 'earth' },
  { zh: '白蜡金', en: 'Wax Metal', element: 'metal' },
  { zh: '杨柳木', en: 'Willow Wood', element: 'wood' },
  { zh: '泉中水', en: 'Spring Water', element: 'water' },
  { zh: '屋上土', en: 'Roof Earth', element: 'earth' },
  { zh: '霹雳火', en: 'Thunder Fire', element: 'fire' },
  { zh: '松柏木', en: 'Pine Wood', element: 'wood' },
  { zh: '长流水', en: 'River Water', element: 'water' },
  { zh: '沙中金', en: 'Sand Metal', element: 'metal' },
  { zh: '山下火', en: 'Foothill Fire', element: 'fire' },
  { zh: '平地木', en: 'Plain Wood', element: 'wood' },
  { zh: '壁上土', en: 'Wall Earth', element: 'earth' },
  { zh: '金箔金', en: 'Gold Leaf Metal', element: 'metal' },
  { zh: '覆灯火', en: 'Lamp Fire', element: 'fire' },
  { zh: '天河水', en: 'Heavenly River Water', element: 'water' },
  { zh: '大驿土', en: 'Highway Earth', element: 'earth' },
  { zh: '钗钏金', en: 'Jewellery Metal', element: 'metal' },
  { zh: '桑柘木', en: 'Mulberry Wood', element: 'wood' },
  { zh: '大溪水', en: 'Creek Water', element: 'water' },
  { zh: '沙中土', en: 'Sand Earth', element: 'earth' },
  { zh: '天上火', en: 'Sky Fire', element: 'fire' },
  { zh: '石榴木', en: 'Pomegranate Wood', element: 'wood' },
  { zh: '大海水', en: 'Ocean Water', element: 'water' },
];

/** wood → fire → earth → metal → water → wood */
export const GENERATES: Record<Element, Element> = {
  wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood',
};
/** wood ⊣ earth ⊣ water ⊣ fire ⊣ metal ⊣ wood */
export const CONTROLS: Record<Element, Element> = {
  wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood',
};

const mod = (n: number, m: number) => ((n % m) + m) % m;

export const stemIndex = (s: Stem): number => STEM_CHARS.indexOf(s);
export const branchIndex = (b: Branch): number => BRANCH_CHARS.indexOf(b);
export const stemAt = (i: number): Stem => STEM_CHARS[mod(i, 10)];
export const branchAt = (i: number): Branch => BRANCH_CHARS[mod(i, 12)];
export const stemInfo = (s: Stem): StemInfo => STEMS[stemIndex(s)];
export const branchInfo = (b: Branch): BranchInfo => BRANCHES[branchIndex(b)];

export function parsePillar(gz: string): Pillar {
  const chars = [...gz];
  if (chars.length !== 2) throw new Error(`Invalid pillar: ${gz}`);
  const [s, b] = chars;
  if (!STEM_CHARS.includes(s as Stem) || !BRANCH_CHARS.includes(b as Branch)) {
    throw new Error(`Invalid pillar: ${gz}`);
  }
  return { stem: s as Stem, branch: b as Branch };
}

export const pillarText = (p: Pillar): string => p.stem + p.branch;

export function sixtyIndex(p: Pillar): number {
  const s = stemIndex(p.stem);
  const b = branchIndex(p.branch);
  for (let i = s; i < 60; i += 10) if (i % 12 === b) return i;
  throw new Error(`Invalid stem/branch pair: ${pillarText(p)}`);
}

export const pillarAt = (i: number): Pillar => ({ stem: stemAt(i), branch: branchAt(i) });

export function hiddenStems(b: Branch): HiddenStem[] {
  const stems = HIDDEN[b];
  const weights = HIDDEN_WEIGHTS[stems.length];
  return stems.map((stem, i) => ({ stem, weight: weights[i] }));
}

export const naYin = (p: Pillar): NaYin => NA_YIN[Math.floor(sixtyIndex(p) / 2)];

/** The two branches left out of the day pillar's ten-day cycle (旬空). */
export function voidBranches(day: Pillar): [Branch, Branch] {
  const i = sixtyIndex(day);
  const xunStart = i - (i % 10);
  return [branchAt(xunStart + 10), branchAt(xunStart + 11)];
}

/** Present pillars in year → month → day → hour order. */
export function pillarEntries(p: NatalPillars): [PillarKey, Pillar][] {
  const all: [PillarKey, Pillar | null][] = [['year', p.year], ['month', p.month], ['day', p.day], ['hour', p.hour]];
  return all.filter((e): e is [PillarKey, Pillar] => e[1] !== null);
}
