import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useCaps } from '../lib/i18n/caps';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOutDown,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  BellOff,
  Check,
  Clock3,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { playChime } from '../lib/audio/chime';
import type { StepClock } from '../lib/focus/stepTimer';
import { setStepTimerOnScreen } from '../lib/notifications/sessionEnd';
import { getPreferences } from '../lib/storage/preferencesStore';
import { DurationWheels } from './time/DurationWheels';
import { describeDuration, describeRemaining } from '../lib/time/describeDuration';
import { formatCountdown, secondsLeft } from '../lib/time/duration';
import { haptics } from '../lib/ui/haptics';
import { PRESS_SPRING } from '../lib/ui/motion';
import { useAnnounce } from '../lib/ui/useAnnounce';

interface InlineTimerProps {
  initialMinutes: number;
  initialSeconds: number;
  /** Where a timer started before this screen opened stands. Read once. */
  from?: StepClock;
  /** Told at every change of where it stands; null once there is nothing left to come back to. */
  onClock?: (clock: StepClock | null) => void;
  onComplete?: () => void;
  onCompletionStateChange?: (isInCompletionLoop: boolean) => void;
  /** True while there is a countdown to lose: running, or paused part way. */
  onCountingChange?: (isCounting: boolean) => void;
}

type Phase = 'ready' | 'running' | 'paused' | 'editing' | 'done';

// The dial has no hours wheel: a micro-step that needs an hour is not a micro-step.
const MAX_TIMER_SECONDS = 59 * 60 + 59;
const TICK_MS = 250;
// While the alarm is up, a burst every few seconds: noticeable across a room, not a siren.
const ALARM_REPEAT_MS = 3_000;

const KEEP_AWAKE_TAG = 'minito-step-timer';
const noop = () => {};

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

/**
 * The step timer. One surface, one primary action per state, and nothing written twice.
 *
 * Time is kept against an end timestamp, like the focus session, so a busy JS thread or a pause
 * can never make it drift. Give it a key per step: it reads its estimate only once.
 */
export const InlineTimer: React.FC<InlineTimerProps> = ({
  initialMinutes,
  initialSeconds,
  from,
  onClock,
  onComplete,
  onCompletionStateChange,
  onCountingChange,
}) => {
  const { t } = useTranslation();
  const caps = useCaps();
  const initialTotal = Math.max(0, initialMinutes * 60 + initialSeconds);

  // What the countdown runs from. Starts as the step's own estimate; setting a time replaces it,
  // so progress and reset always refer to the time the person actually chose.
  const [plannedTotal, setPlannedTotal] = useState(from?.total ?? initialTotal);
  const [remaining, setRemaining] = useState(() => {
    if (!from) return initialTotal;
    return from.pausedLeftMs === null
      ? secondsLeft(from.endsAt, Date.now())
      : Math.ceil(from.pausedLeftMs / 1000);
  });
  const [phase, setPhase] = useState<Phase>(
    from ? (from.pausedLeftMs === null ? 'running' : 'paused') : 'ready'
  );
  // What stood before the wheels were opened.
  const [beforeEdit, setBeforeEdit] = useState({ planned: 0, left: 0, isMidway: false });
  // Part way through a countdown, also while its time is being changed.
  const isMidway = phase === 'paused' || (phase === 'editing' && beforeEdit.isMidway);

  const endAtRef = useRef(from?.endsAt ?? 0);
  const dialRef = useRef<number | null>(null);
  const alarmRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const burstRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const pressScale = useSharedValue(1);
  const alarmPulse = useSharedValue(0);

  const stopAlarm = useCallback(() => {
    if (alarmRef.current) clearInterval(alarmRef.current);
    alarmRef.current = null;
    burstRef.current.forEach(clearTimeout);
    burstRef.current = [];
    cancelAnimation(alarmPulse);
    alarmPulse.value = withTiming(0, { duration: 200 });
  }, [alarmPulse]);

  useEffect(() => stopAlarm, [stopAlarm]);

  const burst = useCallback(() => {
    haptics.commit();
    burstRef.current.push(
      setTimeout(() => haptics.commit(), 170),
      setTimeout(() => haptics.commit(), 340)
    );
  }, []);

  // The countdown, derived from the end timestamp on every tick.
  useEffect(() => {
    if (phase !== 'running') return;
    const tick = () => {
      const left = secondsLeft(endAtRef.current, Date.now());
      setRemaining(left);
      if (left === 0) {
        setPhase('done');
      }
    };
    tick();
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, [phase]);

  const isCounting = phase === 'running' || isMidway;
  useEffect(() => {
    if (!isCounting) return;
    onCountingChange?.(true);
    return () => onCountingChange?.(false);
  }, [isCounting, onCountingChange]);

  // While it can be seen here it rings here, and the phone keeps quiet.
  const isRinging = phase === 'running' || phase === 'done';
  useEffect(() => {
    if (!isRinging) return;
    setStepTimerOnScreen(true);
    return () => setStepTimerOnScreen(false);
  }, [isRinging]);

  // A phone left on the desk would otherwise go dark after half a minute, and its alarm with it.
  useEffect(() => {
    if (phase !== 'running') return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(noop);
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(noop);
    };
  }, [phase]);

  // Entering and leaving the alarm, reported once per change rather than from inside a tick.
  useEffect(() => {
    if (phase !== 'done') return;
    onCompletionStateChange?.(true);
    // Out of sight the phone's own notification makes the sound, for those who asked for it.
    if (AppState.currentState === 'active' || !getPreferences().endAlert) playChime();
    burst();
    alarmRef.current = setInterval(burst, ALARM_REPEAT_MS);
    alarmPulse.value = withRepeat(
      withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    return () => {
      stopAlarm();
      onCompletionStateChange?.(false);
      // Stopped or walked away from: either way it has been heard.
      onClock?.(null);
    };
  }, [phase, burst, stopAlarm, alarmPulse, onCompletionStateChange, onClock]);

  const start = () => {
    if (plannedTotal <= 0) return;
    const from = remaining > 0 ? remaining : plannedTotal;
    endAtRef.current = Date.now() + from * 1000;
    setRemaining(from);
    setPhase('running');
    onClock?.({ total: plannedTotal, endsAt: endAtRef.current, pausedLeftMs: null });
    haptics.press();
  };

  const tellPaused = (total: number, leftMs: number) =>
    onClock?.({ total, endsAt: Date.now() + leftMs, pausedLeftMs: leftMs });

  const pause = () => {
    const leftMs = endAtRef.current - Date.now();
    // The next tick ends it.
    if (leftMs <= 0) return;
    setRemaining(Math.ceil(leftMs / 1000));
    setPhase('paused');
    tellPaused(plannedTotal, leftMs);
    haptics.selection();
  };

  const reset = () => {
    setRemaining(plannedTotal);
    setPhase('ready');
    onClock?.(null);
    haptics.tap();
  };

  const dismissAlarm = () => {
    haptics.press();
    setRemaining(plannedTotal);
    setPhase('ready');
    onComplete?.();
  };

  // Before the start, setting a time replaces the plan. Part way through it changes what is left,
  // and what has already passed still counts.
  const setLeft = (seconds: number) => {
    const left = Math.max(0, Math.min(seconds, MAX_TIMER_SECONDS));
    const planned = isMidway ? Math.min(plannedTotal - remaining + left, MAX_TIMER_SECONDS) : left;
    setPlannedTotal(planned);
    setRemaining(left);
    return { planned, left };
  };

  const nudge = (deltaMinutes: number) => {
    haptics.selection();
    const { planned, left } = setLeft(remaining + deltaMinutes * 60);
    if (isMidway) tellPaused(planned, left * 1000);
  };

  const openEditor = () => {
    haptics.selection();
    setBeforeEdit({ planned: plannedTotal, left: remaining, isMidway });
    setPhase('editing');
  };

  const closeEditor = () => {
    haptics.tap();
    // Pressed while a wheel still turns: what was in the window counts.
    const chosen = dialRef.current ?? remaining;
    dialRef.current = null;
    if (chosen > 0) {
      const { planned, left } = setLeft(chosen);
      if (isMidway) tellPaused(planned, left * 1000);
    } else {
      // No time at all is nothing to count: what was there before stays.
      setPlannedTotal(beforeEdit.planned);
      setRemaining(beforeEdit.left);
    }
    setPhase(isMidway ? 'paused' : 'ready');
  };

  const progress =
    plannedTotal > 0 ? Math.min(1, Math.max(0, (plannedTotal - remaining) / plannedTotal)) : 0;
  const isDone = phase === 'done';
  const digits = (
    <Text
      style={[styles.time, phase === 'paused' && styles.timePaused, isDone && styles.timeDone]}
      // A screen reader would read out every second.
      importantForAccessibility="no"
    >
      {formatCountdown(remaining)}
    </Text>
  );
  const canEdit = phase === 'ready' || phase === 'paused';
  const canTakeAway = phase !== 'running' && remaining > 60;
  // Also from zero, up to the most the dial can show.
  const canAdd = phase !== 'running' && remaining < MAX_TIMER_SECONDS;

  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: pressScale.value }] }));
  const alarmStyle = useAnimatedStyle(() => ({ opacity: alarmPulse.value }));
  const pressHandlers = {
    onPressIn: () => {
      pressScale.value = withSpring(0.96, PRESS_SPRING);
    },
    onPressOut: () => {
      pressScale.value = withSpring(1, PRESS_SPRING);
    },
  };

  useAnnounce(isDone ? t('timer.timeUp') : null);

  const header = (
    <View style={styles.header}>
      <View style={styles.headerLabel}>
        {isDone ? (
          <Check size={14} color="#6EE7B7" strokeWidth={2.6} />
        ) : (
          <Clock3 size={14} color="rgba(255,255,255,0.5)" strokeWidth={2.2} />
        )}
        <Text style={[styles.label, isDone && styles.labelDone]}>
          {caps(
            isDone
              ? t('timer.timeUp')
              : phase === 'editing'
                ? t('timer.editTitle')
                : t('timer.title')
          )}
        </Text>
      </View>
      {phase === 'paused' || (phase === 'ready' && remaining !== plannedTotal) ? (
        <TouchableOpacity
          onPress={reset}
          style={styles.resetButton}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('timer.reset')}
        >
          <RotateCcw size={14} color="rgba(255,255,255,0.6)" strokeWidth={2.2} />
        </TouchableOpacity>
      ) : null}
    </View>
  );

  if (phase === 'editing') {
    return (
      <Animated.View entering={FadeIn.duration(180)} style={styles.surface}>
        {header}
        <View style={styles.editor}>
          <DurationWheels
            value={remaining}
            onChange={setLeft}
            onTurning={(seconds) => {
              dialRef.current = seconds;
            }}
          />
        </View>
        <TouchableOpacity
          style={[styles.primary, styles.primaryWide]}
          onPress={closeEditor}
          accessibilityRole="button"
        >
          <Check size={18} color="#FFFFFF" strokeWidth={2.6} />
          <Text style={styles.primaryText}>{t('timer.done')}</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(240)}
      exiting={FadeOutDown.duration(160)}
      style={[styles.surface, isDone && styles.surfaceDone]}
    >
      {/* The alarm breathes through the surface's own border, so nothing spills outside it. */}
      <Animated.View pointerEvents="none" style={[styles.alarmRing, alarmStyle]} />

      {header}

      {canEdit ? (
        <TouchableOpacity
          onPress={openEditor}
          activeOpacity={0.7}
          style={styles.timeBlock}
          accessibilityRole="button"
          accessibilityLabel={`${describeDuration(t, remaining)}, ${t('timer.adjust')}`}
          accessibilityHint={t('timer.editHint')}
        >
          {digits}
          <View style={styles.editChip}>
            <Pencil size={11} color="rgba(255,255,255,0.55)" strokeWidth={2.2} />
            <Text style={styles.editChipText}>{t('timer.adjust')}</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <View
          accessible
          style={styles.timeBlock}
          accessibilityRole="timer"
          accessibilityLabel={describeRemaining(t, remaining, true)}
        >
          {digits}
        </View>
      )}

      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            isDone && styles.fillDone,
            { width: `${(isDone ? 1 : progress) * 100}%` },
          ]}
        />
      </View>

      {isDone ? (
        <AnimatedTouchable
          entering={FadeIn.duration(200)}
          style={[styles.primary, styles.primaryWide, styles.primaryDone, pressStyle]}
          onPress={dismissAlarm}
          {...pressHandlers}
          accessibilityRole="button"
        >
          <BellOff size={18} color="#FFFFFF" strokeWidth={2.4} />
          <Text style={styles.primaryText}>{t('timer.stopAlarm')}</Text>
        </AnimatedTouchable>
      ) : (
        <View style={styles.controls}>
          <TouchableOpacity
            style={[styles.nudge, !canTakeAway && styles.disabled]}
            onPress={() => nudge(-1)}
            disabled={!canTakeAway}
            accessibilityRole="button"
            accessibilityLabel={t('timer.decrease')}
          >
            <Minus size={18} color="#E4E4E7" strokeWidth={2.2} />
          </TouchableOpacity>

          <AnimatedTouchable
            style={[styles.primary, phase === 'running' && styles.primaryRunning, pressStyle]}
            onPress={phase === 'running' ? pause : start}
            disabled={plannedTotal <= 0}
            {...pressHandlers}
            accessibilityRole="button"
          >
            {phase === 'running' ? (
              <Pause size={18} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2.2} />
            ) : (
              <Play size={18} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2.2} />
            )}
            <Text style={styles.primaryText}>
              {phase === 'running'
                ? t('timer.pause')
                : phase === 'paused'
                  ? t('timer.resume')
                  : t('timer.start')}
            </Text>
          </AnimatedTouchable>

          <TouchableOpacity
            style={[styles.nudge, !canAdd && styles.disabled]}
            onPress={() => nudge(1)}
            disabled={!canAdd}
            accessibilityRole="button"
            accessibilityLabel={t('timer.increase')}
          >
            <Plus size={18} color="#E4E4E7" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  surface: {
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.035)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
  },
  surfaceDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.07)',
    borderColor: 'rgba(52, 211, 153, 0.22)',
  },
  alarmRing: {
    position: 'absolute',
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(110, 231, 183, 0.8)',
  },
  header: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  labelDone: {
    color: '#6EE7B7',
  },
  resetButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  timeBlock: {
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 14,
  },
  time: {
    fontSize: 46,
    lineHeight: 54,
    fontWeight: '300',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },
  timePaused: {
    color: 'rgba(255, 255, 255, 0.55)',
  },
  timeDone: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  editChip: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  editChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.55)',
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 16,
  },
  fill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#A78BFA',
  },
  fillDone: {
    backgroundColor: '#34D399',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  nudge: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  disabled: {
    opacity: 0.35,
  },
  primary: {
    flex: 1,
    minHeight: 48,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    // Neutral: the one violet button on the card is the step's own "Next", right below.
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
  },
  primaryWide: {
    flex: 0,
    alignSelf: 'stretch',
  },
  primaryRunning: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  primaryDone: {
    backgroundColor: '#059669',
  },
  primaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  editor: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 16,
  },
});
