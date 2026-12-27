/**
 * What makes a phone on a stand work as a desk clock, kept apart from the screen so the rules can
 * be tested: how large the digits can be, and how they avoid burning into the panel.
 */

// Widths in ems, a little over what the system fonts really use, so the digits never touch the
// edge on a phone whose maker ships a wider face.
const DIGIT_EM = 0.6;
const COLON_EM = 0.3;
// The tallest a line of digits may be, as a share of the height: the rest is the row beneath.
const HEIGHT_SHARE = 0.66;

/** The largest font size at which `text` ("25:00", "1:04:05") fits the space, on one line. */
export function digitSize(text: string, width: number, height: number): number {
  const ems = [...text].reduce((sum, char) => sum + (char === ':' ? COLON_EM : DIGIT_EM), 0);
  if (ems === 0) return 0;
  return Math.max(0, Math.floor(Math.min(width / ems, height * HEIGHT_SHARE)));
}

/** How far the picture may wander from its place, in points. Small enough to go unnoticed. */
export const DRIFT_RANGE = 8;
// Coprime with each other, so the path only repeats after 7 × 5 minutes and covers the area evenly.
const DRIFT_COLUMNS = 7;
const DRIFT_ROWS = 5;

/**
 * Where the picture sits during a given minute. An OLED panel ages where it is lit, and a clock
 * lights the same pixels for hours, day after day. Moving everything a few points once a minute
 * spreads that wear, the way a phone's own always-on clock does.
 */
export function driftAt(minute: number): { x: number; y: number } {
  const step = Math.max(0, Math.floor(minute));
  const place = (index: number, count: number) =>
    (index / (count - 1)) * 2 * DRIFT_RANGE - DRIFT_RANGE;
  // Half a lap in, so a session starts in the middle rather than in a corner.
  return {
    x: place((step + (DRIFT_COLUMNS - 1) / 2) % DRIFT_COLUMNS, DRIFT_COLUMNS),
    y: place((step + (DRIFT_ROWS - 1) / 2) % DRIFT_ROWS, DRIFT_ROWS),
  };
}
