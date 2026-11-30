export const STEM_CHARS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const BRANCH_CHARS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

export type Stem = (typeof STEM_CHARS)[number];
export type Branch = (typeof BRANCH_CHARS)[number];

export type Element = 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export const ELEMENTS: readonly Element[] = ['wood', 'fire', 'earth', 'metal', 'water'];

export type Polarity = 'yang' | 'yin';
export type Gender = 'male' | 'female';

export interface Pillar {
  stem: Stem;
  branch: Branch;
}

export type PillarKey = 'year' | 'month' | 'day' | 'hour';

export interface NatalPillars {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  /** null when the birth time is unknown */
  hour: Pillar | null;
}

/** A calendar date + clock time with no timezone attached. */
export interface WallTime {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number; // 0-23
  minute: number;
}
