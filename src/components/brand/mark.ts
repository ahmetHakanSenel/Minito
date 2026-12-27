/**
 * The Minito mark, in a 120-unit grid: a lowercase "m" whose second arch climbs higher than the
 * first, with the north star above it. Small steps, going up, towards something.
 *
 * The one source of the drawing. The app draws it (MinitoMark.tsx), and the app icons, the site's
 * logo (scripts/build-brand-assets.ts) and the README figures (scripts/readme-art) are made from it.
 *
 * The star is gold and longer than it is wide on purpose. An even four-pointed sparkle over a
 * violet-to-pink gradient is what AI products put on their buttons, and it said that instead.
 */
export const MARK_PATH = 'M26 94 V64 A14 14 0 0 1 54 64 V94 M54 94 V48 A14 14 0 0 1 82 48 V94';
export const MARK_STROKE = 13;

export const STAR_PATH =
  'M99 3 Q101.2 17.4 110 21 Q101.2 25.4 99 43 Q96.8 25.4 88 21 Q96.8 17.4 99 3 Z';
/** Drawn around the star in its own colour, so its long points do not end in nothing. */
export const STAR_STROKE = 0.7;

/** What the mark covers once stroked. */
export const MARK_BOUNDS = { left: 19.5, top: 2.5, right: 110.5, bottom: 100.5 };

type Gradient = {
  from: [x: number, y: number];
  to: [x: number, y: number];
  stops: [offset: number, color: string][];
};

/** Ivory that brightens as it climbs. */
export const STEPS_GRADIENT: Gradient = {
  from: [20, 100],
  to: [90, 30],
  stops: [
    [0, '#A99BD6'],
    [0.55, '#E4DDF8'],
    [1, '#FFFFFF'],
  ],
};

export const STAR_GRADIENT: Gradient = {
  from: [99, 3],
  to: [103, 43],
  stops: [
    [0, '#FFEBC4'],
    [1, '#FFB04A'],
  ],
};
