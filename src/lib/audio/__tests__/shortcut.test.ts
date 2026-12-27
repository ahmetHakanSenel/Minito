import { isShortcutReachable, isSoundShortcutVisible } from '../shortcut';

describe('isShortcutReachable', () => {
  it('leaves exactly one button to press on every screen', () => {
    const [root, inFocus] = [false, true];
    expect(isShortcutReachable('/focus', inFocus, 'ios')).toBe(true);
    expect(isShortcutReachable('/focus', root, 'ios')).toBe(false);
    expect(isShortcutReachable('/planner', root, 'ios')).toBe(true);
    expect(isShortcutReachable('/planner', inFocus, 'ios')).toBe(false);
    expect(isShortcutReachable('/focus', root, 'android')).toBe(true);
    expect(isShortcutReachable('/focus', inFocus, 'android')).toBe(false);
  });
});

describe('isSoundShortcutVisible', () => {
  it('waits only on the screens where someone works', () => {
    expect(['/', '/focus', '/planner'].every((path) => isSoundShortcutVisible(path, false))).toBe(
      true
    );
    expect(
      ['/settings', '/privacy', '/account', '/stats', '/history'].some((path) =>
        isSoundShortcutVisible(path, false)
      )
    ).toBe(false);
  });

  it('follows a playing sound everywhere it is not already covered', () => {
    expect(isSoundShortcutVisible('/settings', true)).toBe(true);
    expect(isSoundShortcutVisible('/sounds', true)).toBe(false);
    expect(isSoundShortcutVisible('/panic', true)).toBe(false);
    expect(isSoundShortcutVisible('/timer', true)).toBe(false);
  });
});
