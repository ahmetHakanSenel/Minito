import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pause, Play, RotateCwSquare, Volume2, VolumeX, X } from 'lucide-react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import * as ScreenOrientation from 'expo-screen-orientation';
import { NavigationBar } from 'expo-navigation-bar';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useTranslation } from 'react-i18next';
import { useAudioContext } from '../../context/AudioContext';
import { digitSize, driftAt } from '../../lib/focus/deskClock';
import { MIN_RECORDED_SEC } from '../../lib/focus/runningSession';
import { describeRemaining } from '../../lib/time/describeDuration';
import { formatCountdown, formatWallClock } from '../../lib/time/duration';
import { useIs24Hour } from '../../lib/time/useIs24Hour';
import { haptics } from '../../lib/ui/haptics';
import { useAnnounce } from '../../lib/ui/useAnnounce';
import { useCountdown, type CountdownStart } from './useCountdown';
import { usePickups } from './usePickups';

export type FocusTimerResult = {
  /** Seconds really spent, added minutes included and pauses left out. */
  durationSec: number;
  pickupCount: number;
  completed: boolean;
  /** When it ran out, which may be before anyone was looking. */
  endedAt: number;
};

/** Where the session stands, in moments rather than in ticks. */
export type FocusTimerClock = CountdownStart & { total: number };

type FocusTimerProps = {
  durationSec: number;
  title: string;
  /** Where a session that outlived the app stood. */
  from?: CountdownStart;
  /** Told at the start and at every change: paused, resumed, time added. */
  onClock: (clock: FocusTimerClock) => void;
  /** The session ran out, or was ended early with enough time in it to be worth keeping. */
  onEnd: (result: FocusTimerResult) => void;
  /** Left within the first minute: a change of mind rather than a session. */
  onCancel: () => void;
};

const CONTROLS_VISIBLE_MS = 4_000;
// Once nobody has touched it for this long it is a clock on a desk: it steps back.
const DIM_AFTER_MS = 45_000;
const DIMMED = 0.65;
const NUDGE_VISIBLE_MS = 4_000;
const CLOCK_TICK_MS = 5_000;
const ADD_SECONDS = 5 * 60;
// A pause is a pause, not a reason to keep a screen lit all night.
const PAUSED_AWAKE_MS = 5 * 60_000;

// Warm on black: easier on the eyes at night than violet or white, and the colour of the star.
const INK = '#F4F1EA';
const GOLD = '#E8B96A';
const TRACK = 'rgba(244, 241, 234, 0.10)';

const noop = () => {};
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function ProgressRing({ size, progress }: { size: number; progress: SharedValue<number> }) {
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - progress.value),
    // A round cap on an empty arc still draws a dot; nothing has passed yet, so nothing is drawn.
    strokeOpacity: progress.value > 0 ? 1 : 0,
  }));

  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={TRACK}
        strokeWidth={stroke}
        fill="none"
      />
      <AnimatedCircle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={GOLD}
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${length} ${length}`}
        animatedProps={animatedProps}
        // Start at twelve o'clock and fill clockwise.
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </Svg>
  );
}

function ProgressLine({ progress }: { progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));
  return (
    <View style={styles.line}>
      <Animated.View style={[styles.lineFill, style]} />
    </View>
  );
}

/**
 * The timed focus session, made to be looked at from across a desk.
 *
 * Upright it is a ring; on its side it becomes a clock, the digits as large as the screen allows.
 * It behaves like something that stands there for hours: the bars are gone, the picture wanders a
 * few points a minute so it cannot burn in, it dims once nobody touches it, and one tap brings
 * everything back.
 */
export function FocusTimer({
  durationSec,
  title,
  from,
  onClock,
  onEnd,
  onCancel,
}: FocusTimerProps) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isLandscape = width > height;
  const is24Hour = useIs24Hour();

  const { remaining, total, isPaused, pausedLeftMs, isOver, endsAt, progress, pause, resume, add } =
    useCountdown(durationSec, from);

  useEffect(() => {
    onClock({ total, endsAt, pausedLeftMs });
  }, [onClock, total, endsAt, pausedLeftMs]);

  const { currentTrack, isPlaying, toggle } = useAudioContext();

  // The time of day keeps its own beat: a paused session is still standing on the desk as a clock,
  // and the end time moves with every minute it waits.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(id);
  }, []);

  const [areControlsVisible, setControlsVisible] = useState(true);
  const [isLeaving, setLeaving] = useState(false);
  const [isNudging, setNudging] = useState(false);
  const [isScreenReaderOn, setScreenReaderOn] = useState(false);

  const pickupsRef = useRef(0);
  const endedRef = useRef(false);
  const wasPausedRef = useRef(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dimTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nudgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const controls = useSharedValue(1);
  const light = useSharedValue(1);

  // --- What is on screen -------------------------------------------------------------------

  // Controls stay for as long as there is a decision open: paused, about to leave, or for someone
  // who finds them by ear and cannot be asked to tap an empty screen first.
  const mustStay = isPaused || isLeaving || isScreenReaderOn;
  const mustStayRef = useRef(mustStay);

  const wake = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (dimTimerRef.current) clearTimeout(dimTimerRef.current);
    light.value = withTiming(1, { duration: 200 });
    controls.value = withTiming(1, { duration: 200 });
    setControlsVisible(true);
    if (mustStayRef.current) return;
    hideTimerRef.current = setTimeout(() => {
      controls.value = withTiming(0, { duration: 400 });
      setControlsVisible(false);
    }, CONTROLS_VISIBLE_MS);
    dimTimerRef.current = setTimeout(() => {
      light.value = withTiming(DIMMED, { duration: 2_000 });
    }, DIM_AFTER_MS);
  }, [controls, light]);

  useEffect(() => {
    mustStayRef.current = mustStay;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a decision opening or closing decides whether the controls stay
    wake();
  }, [mustStay, wake]);

  // Turning the phone is touching it: show what can be done in the new position.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the new layout starts with its controls showing
    wake();
  }, [isLandscape, wake]);

  useEffect(
    () => () => {
      [hideTimerRef, dimTimerRef, nudgeTimerRef].forEach((ref) => {
        if (ref.current) clearTimeout(ref.current);
      });
    },
    []
  );

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReaderOn).catch(noop);
    const subscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      setScreenReaderOn
    );
    return () => subscription.remove();
  }, []);

  // --- The session -------------------------------------------------------------------------

  const end = useCallback(
    (completed: boolean) => {
      if (endedRef.current) return;
      endedRef.current = true;
      onEnd({
        durationSec: Math.max(0, total - remaining),
        pickupCount: pickupsRef.current,
        completed,
        endedAt: completed ? endsAt : Date.now(),
      });
    },
    [onEnd, total, remaining, endsAt]
  );

  useEffect(() => {
    if (isOver) end(true);
  }, [isOver, end]);

  const togglePause = () => {
    haptics.tap();
    if (isPaused) resume();
    else pause();
  };

  const addTime = () => {
    haptics.selection();
    add(ADD_SECONDS);
    wake();
  };

  // One stray tap must not cost someone forty minutes: past the first minute, leaving asks once,
  // with the clock stopped while it does.
  const askToLeave = useCallback(() => {
    haptics.tap();
    // Less than nothing means the phone's clock was set back, which says nothing about how long
    // the session has really run, so it is asked about like any other.
    const elapsed = total - remaining;
    if (elapsed >= 0 && elapsed < MIN_RECORDED_SEC) {
      endedRef.current = true;
      onCancel();
      return;
    }
    if (!isLeaving) wasPausedRef.current = isPaused;
    if (!isPaused) pause();
    setLeaving(true);
  }, [isLeaving, isPaused, onCancel, pause, remaining, total]);

  const stay = useCallback(() => {
    haptics.tap();
    setLeaving(false);
    resume();
  }, [resume]);

  // Going back takes back the question and nothing else: a session paused before it stays paused.
  const closeQuestion = useCallback(() => {
    if (!wasPausedRef.current) {
      stay();
      return;
    }
    haptics.tap();
    setLeaving(false);
  }, [stay]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isLeaving) closeQuestion();
      else askToLeave();
      return true;
    });
    return () => subscription.remove();
  }, [askToLeave, closeQuestion, isLeaving]);

  // Deliberately silent. The phone is already in the reader's hand when this fires, so the words
  // are seen without a buzz, and a vibration at that moment lands as a telling-off.
  const nudge = useCallback(() => {
    pickupsRef.current += 1;
    setNudging(true);
    wake();
    if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current);
    nudgeTimerRef.current = setTimeout(() => setNudging(false), NUDGE_VISIBLE_MS);
  }, [wake]);
  usePickups(!isPaused, isLandscape ? 'landscape' : 'portrait', nudge);

  // --- The phone ---------------------------------------------------------------------------

  useEffect(() => {
    ScreenOrientation.unlockAsync().catch(noop);
    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(noop);
    };
  }, []);

  // Most people keep the phone's own auto-rotate off, and then turning it does nothing. The
  // button turns the clock whatever that setting says; on its side, either side works.
  const turn = () => {
    haptics.selection();
    ScreenOrientation.lockAsync(
      isLandscape
        ? ScreenOrientation.OrientationLock.PORTRAIT_UP
        : ScreenOrientation.OrientationLock.LANDSCAPE
    ).catch(noop);
  };

  useEffect(() => {
    const tag = 'minito-focus-timer';
    const release = () => {
      deactivateKeepAwake(tag).catch(noop);
    };
    activateKeepAwakeAsync(tag).catch(noop);
    const timer = isPaused ? setTimeout(release, PAUSED_AWAKE_MS) : null;
    return () => {
      if (timer) clearTimeout(timer);
      release();
    };
  }, [isPaused]);

  // --- Drawing -----------------------------------------------------------------------------

  const controlsStyle = useAnimatedStyle(() => ({ opacity: controls.value }));
  const lightStyle = useAnimatedStyle(() => ({ opacity: light.value }));
  const touchable = areControlsVisible ? 'auto' : 'none';

  const clock = formatWallClock(new Date(now), is24Hour);
  const endTime = t('focusMode.endsAt', {
    // Paused, the end moves on with the clock.
    time: formatWallClock(new Date(isPaused ? now + remaining * 1000 : endsAt), is24Hour),
  });
  const message = isLeaving
    ? t('focusMode.leaveHint')
    : isPaused
      ? t('focusMode.paused')
      : isNudging
        ? t('focusMode.gentleWarning')
        : null;
  useAnnounce(message);

  const countdown = formatCountdown(remaining);
  const drift = driftAt((total - remaining) / 60);
  // The same on both sides: a camera hole on one of them must not push the clock off centre.
  const side = Math.max(insets.left, insets.right, 24);
  const margin = {
    paddingTop: Math.max(insets.top, 20),
    paddingBottom: Math.max(insets.bottom, 20),
    paddingHorizontal: side,
  };
  const ringSize = Math.min(width - 56, height * 0.5, 440);
  // The size follows the whole session, not this second: digits must not jump at 59:59.
  const widest = total >= 3600 ? '0:00:00' : '00:00';
  const fontSize = isLandscape
    ? digitSize(widest, width - side * 2, height)
    : digitSize(widest, ringSize * 0.78, ringSize);

  const digits = (
    // The digits themselves are kept from a screen reader: it would read out every second.
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={describeRemaining(t, remaining, !isPaused)}
    >
      <Text
        style={[styles.digits, { fontSize }, isPaused && styles.digitsPaused]}
        // Already as large as the screen allows, whatever the phone's text size.
        allowFontScaling={false}
        numberOfLines={1}
        adjustsFontSizeToFit
        importantForAccessibility="no"
      >
        {countdown}
      </Text>
    </View>
  );

  const header = (
    <Animated.View style={[styles.header, controlsStyle]} pointerEvents={touchable}>
      <RoundButton label={t('focusMode.end')} onPress={askToLeave}>
        <X size={20} color={INK} strokeWidth={1.8} />
      </RoundButton>
      <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {/* On its side there is no room to spare: what is happening takes the title's place. */}
        {(isLandscape && message) || title}
      </Text>
      {currentTrack ? (
        <RoundButton
          label={isPlaying ? t('focusMode.soundOff') : t('focusMode.soundOn')}
          onPress={() => {
            haptics.selection();
            void toggle(currentTrack.id);
            wake();
          }}
        >
          {isPlaying ? (
            <Volume2 size={20} color={INK} strokeWidth={1.8} />
          ) : (
            <VolumeX size={20} color={INK} strokeWidth={1.8} />
          )}
        </RoundButton>
      ) : (
        // Keeps the title in the middle.
        <View style={styles.balance} />
      )}
    </Animated.View>
  );

  const actions = isLeaving ? (
    <View style={styles.actions}>
      <TouchableOpacity style={styles.word} onPress={() => end(false)} accessibilityRole="button">
        <Text style={styles.wordText} maxFontSizeMultiplier={1.3}>
          {t('focusMode.endNow')}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.word, styles.wordPrimary]}
        onPress={stay}
        accessibilityRole="button"
      >
        <Text style={[styles.wordText, styles.wordTextPrimary]} maxFontSizeMultiplier={1.3}>
          {t('focusMode.resume')}
        </Text>
      </TouchableOpacity>
    </View>
  ) : (
    <Animated.View style={[styles.actions, controlsStyle]} pointerEvents={touchable}>
      <TouchableOpacity
        style={styles.add}
        onPress={turn}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={t('focusMode.turn')}
      >
        <RotateCwSquare size={22} color={INK} strokeWidth={1.7} />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.play, isPaused && styles.playPaused]}
        onPress={togglePause}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={isPaused ? t('focusMode.resume') : t('focusMode.pause')}
      >
        {isPaused ? (
          <Play size={24} color="#14100A" fill="#14100A" style={styles.playGlyph} />
        ) : (
          <Pause size={24} color={INK} fill={INK} strokeWidth={0} />
        )}
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.add}
        onPress={addTime}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={t('focusMode.addTimeA11y')}
      >
        <Text style={styles.addText} maxFontSizeMultiplier={1.2}>
          {t('focusMode.addTime')}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );

  const messageLine = (
    // Without a message the line only keeps its place, which is nothing to stop at.
    <Text
      style={styles.message}
      maxFontSizeMultiplier={1.3}
      importantForAccessibility={message ? 'auto' : 'no'}
      accessibilityElementsHidden={!message}
    >
      {message ?? ' '}
    </Text>
  );

  return (
    <View style={styles.root}>
      <StatusBar hidden animated />
      {Platform.OS === 'android' ? <NavigationBar hidden /> : null}

      <Pressable
        style={styles.fill}
        onPress={wake}
        accessible={false}
        importantForAccessibility="no"
      >
        <Animated.View
          style={[
            styles.fill,
            lightStyle,
            { transform: [{ translateX: drift.x }, { translateY: drift.y }] },
            margin,
          ]}
        >
          {isLandscape ? (
            <>
              <View style={[styles.stage, styles.center]} pointerEvents="none">
                {digits}
              </View>
              {header}
              <View style={styles.spacer} />
              <ProgressLine progress={progress} />
              <View style={styles.footer}>
                <Text style={styles.footerText} maxFontSizeMultiplier={1.3}>
                  {clock}
                </Text>
                {actions}
                <Text style={[styles.footerText, styles.footerEnd]} maxFontSizeMultiplier={1.3}>
                  {endTime}
                </Text>
              </View>
            </>
          ) : (
            <>
              {header}
              <View style={[styles.spacer, styles.center]}>
                <View style={[styles.center, { width: ringSize, height: ringSize }]}>
                  <ProgressRing size={ringSize} progress={progress} />
                  {digits}
                  <Text style={styles.ringClock} maxFontSizeMultiplier={1.2}>
                    {endTime}
                  </Text>
                </View>
                {messageLine}
              </View>
              {actions}
              <Text style={styles.portraitClock} maxFontSizeMultiplier={1.3}>
                {clock}
              </Text>
            </>
          )}
        </Animated.View>
      </Pressable>
    </View>
  );
}

function RoundButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <TouchableOpacity
      style={styles.round}
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {children}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    // True black: on an OLED screen those pixels are off, which is what lets it stand all day.
    backgroundColor: '#000000',
  },
  fill: {
    flex: 1,
  },
  // The digits stand a little above the middle, clear of the row beneath them.
  stage: {
    ...StyleSheet.absoluteFill,
    bottom: 40,
  },
  spacer: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
    color: 'rgba(244, 241, 234, 0.7)',
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(244, 241, 234, 0.08)',
  },
  digits: {
    color: INK,
    fontWeight: '300',
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
    textAlign: 'center',
  },
  digitsPaused: {
    opacity: 0.45,
  },
  ringClock: {
    marginTop: 2,
    fontSize: 15,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    color: 'rgba(244, 241, 234, 0.65)',
  },
  message: {
    marginVertical: 14,
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
    color: 'rgba(244, 241, 234, 0.75)',
  },
  line: {
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
    backgroundColor: TRACK,
  },
  lineFill: {
    height: 3,
    borderRadius: 1.5,
    backgroundColor: GOLD,
  },
  footer: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerText: {
    flex: 1,
    fontSize: 18,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    color: 'rgba(244, 241, 234, 0.6)',
  },
  footerEnd: {
    textAlign: 'right',
  },
  portraitClock: {
    marginTop: 18,
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    color: 'rgba(244, 241, 234, 0.6)',
  },
  actions: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  play: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(244, 241, 234, 0.12)',
  },
  playPaused: {
    backgroundColor: GOLD,
  },
  // A triangle's middle is not the middle of its box; nudged so it looks centred.
  playGlyph: {
    marginLeft: 3,
  },
  balance: {
    width: 44,
  },
  // Both sides equally wide, so the pause button stays in the exact middle.
  add: {
    height: 56,
    width: 80,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(244, 241, 234, 0.08)',
  },
  addText: {
    fontSize: 15,
    fontWeight: '600',
    color: INK,
  },
  word: {
    height: 52,
    minWidth: 128,
    paddingHorizontal: 22,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(244, 241, 234, 0.10)',
  },
  wordPrimary: {
    backgroundColor: GOLD,
  },
  wordText: {
    fontSize: 16,
    fontWeight: '600',
    color: INK,
  },
  wordTextPrimary: {
    color: '#14100A',
  },
});
