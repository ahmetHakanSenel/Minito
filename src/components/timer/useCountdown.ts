import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  ReduceMotion,
  cancelAnimation,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { secondsLeft } from '../../lib/time/duration';

const TICK_MS = 250;

// The line or ring moves in steps too small to see. In a 25 minute session that is about one
// drawing a second instead of one on every frame, and the phone rests in between.
const STEPS = 1800;
const inSteps = (progress: number) => {
  'worklet';
  return Math.floor(progress * STEPS) / STEPS;
};

/**
 * Progress is a reading of the time left, not decoration, so it ignores the system's reduce-motion
 * setting: honouring it would make Reanimated jump to the end the moment a session starts.
 */
const sweep = (durationMs: number) => ({
  duration: durationMs,
  easing: inSteps,
  reduceMotion: ReduceMotion.Never,
});

/** Where a session kept on disk stood. */
export type CountdownStart = { endsAt: number; pausedLeftMs: number | null };

export type Countdown = {
  /** Whole seconds left. */
  remaining: number;
  /** The whole session in seconds, added minutes included. */
  total: number;
  isPaused: boolean;
  /** What is left, as of the pause; null while it runs. */
  pausedLeftMs: number | null;
  isOver: boolean;
  /** Epoch ms at which it runs out, as of the last start, resume or added time. */
  endsAt: number;
  /** 0 at the start, 1 at the end; moves on the UI thread. */
  progress: SharedValue<number>;
  pause: () => void;
  resume: () => void;
  add: (seconds: number) => void;
};

/**
 * A countdown kept against an absolute end time rather than by counting ticks, so a throttled
 * thread, a pause or an hour in the background can never make it drift.
 */
export function useCountdown(durationSec: number, from?: CountdownStart): Countdown {
  const [endsAt, setEndsAt] = useState(() => from?.endsAt ?? Date.now() + durationSec * 1000);
  const [pausedLeftMs, setPausedLeftMs] = useState<number | null>(from?.pausedLeftMs ?? null);
  const [remaining, setRemaining] = useState(() => {
    if (!from) return durationSec;
    return from.pausedLeftMs === null
      ? secondsLeft(from.endsAt, Date.now())
      : Math.ceil(from.pausedLeftMs / 1000);
  });
  const [total, setTotal] = useState(durationSec);
  const isPaused = pausedLeftMs !== null;

  const endAtRef = useRef(endsAt);
  const totalRef = useRef(durationSec);
  const progress = useSharedValue(0);

  // Puts the line where the time really is, and sets it moving from there.
  const draw = useCallback(
    (leftMs: number, isMoving: boolean) => {
      cancelAnimation(progress);
      progress.value = 1 - Math.min(1, leftMs / (totalRef.current * 1000));
      if (isMoving && leftMs > 0) progress.value = withTiming(1, sweep(leftMs));
    },
    [progress]
  );

  useEffect(() => {
    draw(pausedLeftMs ?? Math.max(0, endAtRef.current - Date.now()), pausedLeftMs === null);
    return () => cancelAnimation(progress);
    // One countdown per mount: a new session is a new screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const tick = () => setRemaining(secondsLeft(endAtRef.current, Date.now()));
    const id = setInterval(tick, TICK_MS);
    // Back from the background: the digits correct themselves, the line has to be told.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      tick();
      draw(Math.max(0, endAtRef.current - Date.now()), true);
    });
    return () => {
      clearInterval(id);
      subscription.remove();
    };
  }, [isPaused, draw]);

  const pause = useCallback(() => {
    const leftMs = Math.max(0, endAtRef.current - Date.now());
    draw(leftMs, false);
    setPausedLeftMs(leftMs);
  }, [draw]);

  const resume = useCallback(() => {
    if (pausedLeftMs === null) return;
    endAtRef.current = Date.now() + pausedLeftMs;
    setEndsAt(endAtRef.current);
    draw(pausedLeftMs, true);
    setPausedLeftMs(null);
  }, [draw, pausedLeftMs]);

  const add = useCallback(
    (seconds: number) => {
      totalRef.current += seconds;
      setTotal(totalRef.current);
      let leftMs: number;
      if (pausedLeftMs === null) {
        endAtRef.current += seconds * 1000;
        setEndsAt(endAtRef.current);
        leftMs = endAtRef.current - Date.now();
      } else {
        leftMs = pausedLeftMs + seconds * 1000;
        setPausedLeftMs(leftMs);
      }
      setRemaining(Math.ceil(leftMs / 1000));
      draw(leftMs, pausedLeftMs === null);
    },
    [draw, pausedLeftMs]
  );

  return {
    remaining,
    total,
    isPaused,
    pausedLeftMs,
    endsAt,
    isOver: remaining === 0 && !isPaused,
    progress,
    pause,
    resume,
    add,
  };
}
