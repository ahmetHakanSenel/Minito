import { opensIn } from '../planLimit';

describe('opensIn', () => {
  it.each([
    [0, { unit: 'minutes', count: 1 }],
    [61, { unit: 'minutes', count: 2 }],
    [3540, { unit: 'minutes', count: 59 }],
    [3541, { unit: 'hours', count: 1 }],
    [3601, { unit: 'hours', count: 2 }],
    [86_400, { unit: 'hours', count: 24 }],
  ])('never promises too early: %i seconds', (seconds, expected) => {
    expect(opensIn(seconds)).toEqual(expected);
  });
});
