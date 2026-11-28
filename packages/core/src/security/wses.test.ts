import { describe, expect, it } from 'vitest';
import { calculateWses, WSES_REQUIREMENTS } from './wses';

describe('WSES assessment', () => {
  it('calculates 32 requirement records and ranks components', () => {
    const result = calculateWses();
    expect(WSES_REQUIREMENTS).toHaveLength(32);
    expect(result.totalRequirements).toBe(32);
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.components[0]!.score).toBeGreaterThanOrEqual(result.components.at(-1)!.score);
  });

  it('uses a transparent status weighting model', () => {
    const result = calculateWses([
      { id: 'SR-01', title: 'Verified', component: 'Test', weight: 3, status: 'Verified' },
      { id: 'SR-02', title: 'Planned', component: 'Test', weight: 1, status: 'Planned' },
    ]);
    expect(result.overallScore).toBe(75);
  });

  it('ranks components by descending weighted score', () => {
    const result = calculateWses();
    for (let index = 1; index < result.components.length; index += 1) {
      expect(result.components[index - 1]!.score).toBeGreaterThanOrEqual(result.components[index]!.score);
    }
  });
});
