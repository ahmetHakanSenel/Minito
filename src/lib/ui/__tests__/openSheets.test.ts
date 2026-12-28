import { sheetOpened, useIsAppCovered, useIsSheetOpen } from '../openSheets';

// Without a renderer: each hook hands back the store it would have React watch.
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useSyncExternalStore: (subscribe: unknown, read: unknown) => ({ subscribe, read }),
}));

type Store = { subscribe: (listener: () => void) => () => void; read: () => boolean };

/** What a screen using the hook would show, kept up to date only by being told of a change. */
function watch(hook: () => boolean) {
  const { subscribe, read } = hook() as unknown as Store;
  const seen = { now: read(), stop: () => {} };
  seen.stop = subscribe(() => {
    seen.now = read();
  });
  return seen;
}

const covered = watch(useIsAppCovered);
const open = watch(useIsSheetOpen);

it('covers the app while a sheet drawn over it is up', () => {
  const close = sheetOpened(true);
  expect(covered.now).toBe(true);
  expect(open.now).toBe(true);

  close();
  expect(covered.now).toBe(false);
  expect(open.now).toBe(false);
});

it('stays covered until the last of two such sheets is gone', () => {
  const closeFirst = sheetOpened(true);
  const closeSecond = sheetOpened(true);

  closeFirst();
  expect(covered.now).toBe(true);

  closeSecond();
  expect(covered.now).toBe(false);
});

it('does not count a sheet inside one screen as covering the app', () => {
  const closeInScreen = sheetOpened(false);
  expect(open.now).toBe(true);
  expect(covered.now).toBe(false);

  // Nor does closing it uncover what another sheet still covers.
  const closeOverApp = sheetOpened(true);
  closeInScreen();
  expect(covered.now).toBe(true);

  closeOverApp();
  expect(covered.now).toBe(false);
});
