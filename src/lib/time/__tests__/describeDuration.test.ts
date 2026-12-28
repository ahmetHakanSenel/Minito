import { createInstance } from 'i18next';
import en from '../../i18n/locales/en.json';
import { describeRemaining } from '../describeDuration';

describe('describeRemaining', () => {
  const i18n = createInstance();
  beforeAll(() => i18n.init({ lng: 'en', resources: { en: { translation: en } } }));
  const spoken = (seconds: number, isRunning = true) =>
    describeRemaining(i18n.t, seconds, isRunning);

  it('changes once a minute while a countdown runs', () => {
    const minute = Array.from({ length: 60 }, (_, index) => spoken(14 * 60 - index));
    expect(new Set(minute)).toEqual(new Set(['14 min remaining']));
    expect(spoken(13 * 60)).toBe('13 min remaining');
  });

  it('counts the last minute in tens', () => {
    expect(new Set([60, 59, 51].map((seconds) => spoken(seconds))).size).toBe(1);
    expect(spoken(50)).toBe('50 sec remaining');
    expect(spoken(41)).toBe('50 sec remaining');
  });

  it('is exact while it stands still', () => {
    expect(spoken(14 * 60 + 36, false)).toContain('36');
  });
});
