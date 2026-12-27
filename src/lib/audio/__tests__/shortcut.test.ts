import { isSoundShortcutVisible } from '../shortcut';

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
