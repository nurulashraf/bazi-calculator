import { describe, it, expect } from 'vitest';
import { elementBalance, toPercentages } from './elements';
import { parsePillar } from './tables';

const chart = {
  year: parsePillar('庚午'), month: parsePillar('辛巳'), day: parsePillar('庚辰'), hour: parsePillar('癸未'),
};

describe('elementBalance', () => {
  it('counts stems as 1 and hidden stems by weight', () => {
    const t = elementBalance(chart);
    expect(t.metal).toBeCloseTo(3.3);
    expect(t.earth).toBeCloseTo(1.6);
    expect(t.fire).toBeCloseTo(1.6);
    expect(t.water).toBeCloseTo(1.1);
    expect(t.wood).toBeCloseTo(0.4);
  });

  it('converts to percentages summing to 100', () => {
    const p = toPercentages(elementBalance(chart));
    expect(Object.values(p).reduce((a, b) => a + b, 0)).toBeCloseTo(100);
    expect(p.metal).toBeCloseTo(41.25);
  });
});
