import { DRIFT_RANGE, digitSize, driftAt } from '../deskClock';

describe('digitSize', () => {
  it('fills the width of a phone lying on its side', () => {
    const size = digitSize('25:00', 780, 340);
    // Four digits and a colon at that size really do fit the width.
    expect(size * (4 * 0.6 + 0.3)).toBeLessThanOrEqual(780);
    expect(size).toBeGreaterThan(200);
  });

  it('makes room for the hours without leaving the screen', () => {
    expect(digitSize('1:04:05', 780, 340)).toBeLessThan(digitSize('25:00', 780, 340));
  });

  it('never grows past the height, however wide the screen', () => {
    expect(digitSize('05:00', 5000, 300)).toBeLessThan(300);
  });

  it('is zero rather than infinite with nothing to draw', () => {
    expect(digitSize('', 780, 340)).toBe(0);
  });
});

describe('driftAt', () => {
  const minutes = Array.from({ length: 35 }, (_, minute) => driftAt(minute));

  it('starts in the middle', () => {
    expect(driftAt(0)).toEqual({ x: 0, y: 0 });
  });

  it('stays within a few points of its place', () => {
    for (const { x, y } of minutes) {
      expect(Math.abs(x)).toBeLessThanOrEqual(DRIFT_RANGE);
      expect(Math.abs(y)).toBeLessThanOrEqual(DRIFT_RANGE);
    }
  });

  // Burn-in protection that came back to the same pixels every few minutes would protect little.
  it('does not return to the same place for more than half an hour', () => {
    expect(new Set(minutes.map(({ x, y }) => `${x},${y}`)).size).toBe(35);
  });

  it('moves every single minute', () => {
    for (let minute = 1; minute < minutes.length; minute += 1) {
      expect(minutes[minute]).not.toEqual(minutes[minute - 1]);
    }
  });
});
