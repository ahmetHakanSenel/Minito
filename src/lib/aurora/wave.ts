/**
 * The background light, as numbers.
 *
 * It is on every screen and never stops, so its cost is paid all the time: moved on every frame,
 * it kept the phone redrawing 60 to 120 times a second while nothing happened. It drifts about
 * two points a second, so far fewer steps look exactly the same.
 */
export const DRIFT_CYCLE_MS = 36_000;
export const DRIFT_STEPS_PER_SECOND = 12;

/**
 * An easing that holds still between steps. A frame on which no value changes is a frame nobody
 * has to draw.
 */
export function inSteps(cycleMs: number, stepsPerSecond: number): (progress: number) => number {
  const steps = Math.round((cycleMs / 1000) * stepsPerSecond);
  return (progress) => Math.floor(progress * steps) / steps;
}

type WaveOptions = {
  /** How many times it goes there and back in one cycle. Whole, or the loop would jump. */
  repeats?: number;
  /** Where in its movement it starts, 0 to 1. Keeps the lights from moving in step. */
  offset?: number;
};

const POINTS_PER_REPEAT = 32;

/**
 * A slow swing between two values, as a table that can run without JavaScript: the native side
 * only knows how to draw straight lines between points.
 */
export function wave(from: number, to: number, { repeats = 1, offset = 0 }: WaveOptions = {}) {
  const points = POINTS_PER_REPEAT * repeats;
  const inputRange = Array.from({ length: points + 1 }, (_, index) => index / points);
  const outputRange = inputRange.map((progress) => {
    const swing = (1 - Math.cos(2 * Math.PI * (progress * repeats + offset))) / 2;
    return from + (to - from) * swing;
  });
  return { inputRange, outputRange };
}
