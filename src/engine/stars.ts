import { branchAt, branchIndex, pillarEntries, voidBranches } from './tables';
import type { Branch, NatalPillars, PillarKey, Stem } from './types';

export type StarId =
  | 'nobleman' | 'academic' | 'goatBlade' | 'prosperity'
  | 'peachBlossom' | 'travellingHorse' | 'canopy' | 'generalStar'
  | 'kongWang' | 'redPhoenix' | 'heavenlyJoy';

export const STARS: Record<StarId, { zh: string; en: string }> = {
  nobleman: { zh: '天乙贵人', en: 'Nobleman' },
  academic: { zh: '文昌', en: 'Academic Star' },
  goatBlade: { zh: '羊刃', en: 'Goat Blade' },
  prosperity: { zh: '禄神', en: 'Prosperity Star' },
  peachBlossom: { zh: '桃花', en: 'Peach Blossom' },
  travellingHorse: { zh: '驿马', en: 'Travelling Horse' },
  canopy: { zh: '华盖', en: 'Canopy' },
  generalStar: { zh: '将星', en: 'General Star' },
  kongWang: { zh: '空亡', en: 'Void' },
  redPhoenix: { zh: '红鸾', en: 'Red Phoenix' },
  heavenlyJoy: { zh: '天喜', en: 'Heavenly Joy' },
};

export interface StarHit {
  id: StarId;
  pillar: PillarKey;
}

// Keyed by Day Master (and, for Nobleman, the year stem too)
const NOBLEMAN: Record<Stem, Branch[]> = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  辛: ['寅', '午'],
  壬: ['巳', '卯'], 癸: ['巳', '卯'],
};
const ACADEMIC: Record<Stem, Branch> = {
  甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯',
};
const GOAT_BLADE: Partial<Record<Stem, Branch>> = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };
const PROSPERITY: Record<Stem, Branch> = {
  甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
};

// Keyed by the Three-Harmony frame of the year or day branch
type GroupStar = 'peachBlossom' | 'travellingHorse' | 'canopy' | 'generalStar';
export const FRAME_OF: Record<Branch, '申子辰' | '寅午戌' | '巳酉丑' | '亥卯未'> = {
  申: '申子辰', 子: '申子辰', 辰: '申子辰',
  寅: '寅午戌', 午: '寅午戌', 戌: '寅午戌',
  巳: '巳酉丑', 酉: '巳酉丑', 丑: '巳酉丑',
  亥: '亥卯未', 卯: '亥卯未', 未: '亥卯未',
};
export const GROUP_STARS: Record<GroupStar, Record<string, Branch>> = {
  peachBlossom: { 申子辰: '酉', 寅午戌: '卯', 巳酉丑: '午', 亥卯未: '子' },
  travellingHorse: { 申子辰: '寅', 寅午戌: '申', 巳酉丑: '亥', 亥卯未: '巳' },
  canopy: { 申子辰: '辰', 寅午戌: '戌', 巳酉丑: '丑', 亥卯未: '未' },
  generalStar: { 申子辰: '子', 寅午戌: '午', 巳酉丑: '酉', 亥卯未: '卯' },
};

export function findStars(p: NatalPillars): StarHit[] {
  const entries = pillarEntries(p);
  const hits = new Map<string, StarHit>();
  const mark = (id: StarId, targets: Branch[], exclude?: PillarKey) => {
    for (const [key, pillar] of entries) {
      if (key === exclude) continue;
      if (targets.includes(pillar.branch)) hits.set(`${id}:${key}`, { id, pillar: key });
    }
  };

  const dm = p.day.stem;
  mark('nobleman', [...NOBLEMAN[dm], ...NOBLEMAN[p.year.stem]]);
  mark('academic', [ACADEMIC[dm]]);
  const blade = GOAT_BLADE[dm];
  if (blade) mark('goatBlade', [blade]);
  mark('prosperity', [PROSPERITY[dm]]);

  for (const id of Object.keys(GROUP_STARS) as GroupStar[]) {
    // Look from the year/day branch at the OTHER pillars, never at the reference pillar itself.
    mark(id, [GROUP_STARS[id][FRAME_OF[p.year.branch]]], 'year');
    mark(id, [GROUP_STARS[id][FRAME_OF[p.day.branch]]], 'day');
  }

  mark('kongWang', voidBranches(p.day));

  const redPhoenix = branchAt(3 - branchIndex(p.year.branch)); // 子→卯, 丑→寅, … counting backwards
  mark('redPhoenix', [redPhoenix]);
  mark('heavenlyJoy', [branchAt(branchIndex(redPhoenix) + 6)]);

  return [...hits.values()];
}
