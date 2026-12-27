import { DRIFT_CYCLE_MS, DRIFT_STEPS_PER_SECOND, inSteps, wave } from '../wave';

describe('wave', () => {
  it('swings from one value to the other and back', () => {
    const { outputRange } = wave(10, 30);
    expect(outputRange[0]).toBeCloseTo(10);
    expect(outputRange[outputRange.length / 2 - 0.5]).toBeCloseTo(30);
    expect(Math.min(...outputRange)).toBeGreaterThanOrEqual(10);
    expect(Math.max(...outputRange)).toBeLessThanOrEqual(30);
  });

  it('ends exactly where it starts, so the loop has no jump', () => {
    for (const options of [{}, { offset: 0.3 }, { repeats: 2, offset: 0.15 }]) {
      const { outputRange } = wave(0, 1, options);
      expect(outputRange[outputRange.length - 1]).toBeCloseTo(outputRange[0] ?? NaN);
    }
  });

  it('covers the whole cycle in rising order, as the native driver requires', () => {
    const { inputRange, outputRange } = wave(0, 1, { repeats: 2 });
    expect(inputRange[0]).toBe(0);
    expect(inputRange[inputRange.length - 1]).toBe(1);
    expect(inputRange.every((value, i) => i === 0 || value > (inputRange[i - 1] ?? 0))).toBe(true);
    expect(outputRange).toHaveLength(inputRange.length);
  });
});

describe('inSteps', () => {
  it('asks for about twelve drawings a second, whatever the screen refreshes at', () => {
    const easing = inSteps(DRIFT_CYCLE_MS, DRIFT_STEPS_PER_SECOND);
    const frames = (DRIFT_CYCLE_MS / 1000) * 120;
    const drawn = new Set(Array.from({ length: frames }, (_, i) => easing(i / frames)));
    expect(drawn.size / (DRIFT_CYCLE_MS / 1000)).toBe(12);
  });

  it('never moves the light by a visible amount at once', () => {
    const { outputRange } = wave(0, 30);
    const steps = Array.from({ length: 433 }, (_, i) => {
      const at = (i / 432) * (outputRange.length - 1);
      const low = Math.floor(at);
      const start = outputRange[low] ?? 0;
      return start + ((outputRange[low + 1] ?? start) - start) * (at - low);
    });
    const largest = Math.max(...steps.slice(1).map((v, i) => Math.abs(v - (steps[i] ?? 0))));
    expect(largest).toBeLessThan(0.25);
  });
});
