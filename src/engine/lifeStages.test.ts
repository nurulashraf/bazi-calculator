import { describe, it, expect } from 'vitest';
import { lifeStage } from './lifeStages';

describe('lifeStage', () => {
  it('runs forward for yang stems', () => {
    expect(lifeStage('甲', '亥').zh).toBe('长生');
    expect(lifeStage('甲', '卯').zh).toBe('帝旺');
    expect(lifeStage('庚', '午').zh).toBe('沐浴');
  });

  it('runs backward for yin stems', () => {
    expect(lifeStage('乙', '午').zh).toBe('长生');
    expect(lifeStage('乙', '寅').zh).toBe('帝旺');
  });
});
