import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  ScrollView,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VolumeX, X } from 'lucide-react-native';
import Reanimated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { AUDIO_TRACKS, useAudioContext } from '../context';
import { SoundArt } from '../components/audio/SoundArt';
import { FittingScrollView } from '../components/layout/FittingScrollView';
import { DurationWheels } from '../components/time/DurationWheels';
import { useOfferEndAlert } from '../features/settings/useEndAlert';
import { getPreferences, updatePreferences } from '../lib/storage/preferencesStore';
import { formatWallClock } from '../lib/time/duration';
import { useIs24Hour } from '../lib/time/useIs24Hour';
import { haptics } from '../lib/ui/haptics';
import { PRESS_SPRING } from '../lib/ui/motion';
import { sessionSetup, useSessionSetup } from '../lib/ui/sessionSetup';
import { useReveal } from '../lib/ui/useReveal';

// ============================================================================
// CONSTANTS
// ============================================================================

const PRESET_MINUTES = [15, 25, 45, 60];
const MAX_HOURS = 4;
// Shorter than this is a mis-scroll, not a focus session.
const MIN_SESSION_SEC = 10;

// ============================================================================
// START BUTTON
// ============================================================================

function StartButton({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  const { t } = useTranslation();
  const scale = useSharedValue(1);
  const buttonStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Reanimated.View style={buttonStyle}>
      <TouchableOpacity
        onPressIn={() => {
          if (!disabled) scale.value = withSpring(0.96, PRESS_SPRING);
        }}
        onPressOut={() => {
          scale.value = withSpring(1, PRESS_SPRING);
        }}
        onPress={() => {
          if (disabled) return;
          haptics.commit();
          onPress();
        }}
        activeOpacity={1}
        disabled={disabled}
        style={[styles.startButton, disabled && styles.startButtonDisabled]}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
      >
        <Text style={[styles.startButtonText, disabled && styles.startButtonTextDisabled]}>
          {t('session.start')}
        </Text>
      </TouchableOpacity>
    </Reanimated.View>
  );
}

// ============================================================================
// SESSION SETUP MODAL
// ============================================================================

/** What the sheet is drawn over; see BehindDashboard. */
export function BehindSessionSetup({ children }: { children: React.ReactNode }) {
  const { isOpen } = useSessionSetup();
  return (
    <View style={styles.behind} importantForAccessibility={isOpen ? 'no-hide-descendants' : 'auto'}>
      {children}
    </View>
  );
}

/**
 * Built once, a moment after the planner, and merely shown on the tap. Three wheels are some
 * hundred and twenty rows: created on the tap itself, they kept the finger waiting for a second.
 */
export function SessionSetupModal() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { isOpen: visible, task } = useSessionSetup();
  const progress = useReveal(visible);
  const { currentTrack, isPlaying, beginSession, setSessionTrack, endSession } = useAudioContext();

  const [durationSec, setDurationSec] = useState(() => getPreferences().sessionSeconds);
  // What the wheels show this very moment, one still spinning included: Start uses this, so
  // nobody begins a session of a length they were not looking at.
  const durationRef = useRef(durationSec);
  const chooseDuration = useCallback((seconds: number) => {
    durationRef.current = seconds;
    setDurationSec(seconds);
  }, []);
  const [trackId, setTrackId] = useState<string | null>(null);
  // Held from the press until the sheet opens again: it can still be tapped while it fades.
  const isStartingRef = useRef(false);
  const [now, setNow] = useState(() => Date.now());
  const is24Hour = useIs24Hour();

  // "Ends 14:35" has to stay true while the sheet is open.
  useEffect(() => {
    if (!visible) return;
    const id = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(id);
  }, [visible]);

  // Opening the sheet starts the audio session. The default ambience is whatever is already
  // playing, so a session begun mid-listening simply carries on without a gap.
  useEffect(() => {
    // The wheels go back to the usual length while nobody is looking, not as the sheet opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a cancelled choice is dropped
    chooseDuration(getPreferences().sessionSeconds);
    if (!visible) return;
    isStartingRef.current = false;
    beginSession();
    setNow(Date.now());
    setTrackId(isPlaying ? (currentTrack?.id ?? null) : null);
    // Read once per opening: later changes are the user's own choices in this sheet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handleClose = useCallback(() => {
    haptics.tap();
    // Cancelled before starting: give the home screen its sound back.
    void endSession();
    sessionSetup.close();
  }, [endSession]);

  // The planner going away takes its sheet with it, and the sound that was being tried out.
  useEffect(
    () => () => {
      if (sessionSetup.isOpen()) void endSession();
      sessionSetup.close();
    },
    [endSession]
  );

  useFocusEffect(
    useCallback(() => {
      if (!visible) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        handleClose();
        return true;
      });
      return () => subscription.remove();
    }, [handleClose, visible])
  );

  const handleTrackSelect = useCallback(
    (next: string | null) => {
      haptics.selection();
      setTrackId(next);
      void setSessionTrack(next);
    },
    [setSessionTrack]
  );

  const handlePreset = useCallback(
    (minutes: number) => {
      haptics.selection();
      chooseDuration(minutes * 60);
    },
    [chooseDuration]
  );

  const offerEndAlert = useOfferEndAlert();
  const handleStart = useCallback(async () => {
    const seconds = Math.max(MIN_SESSION_SEC, durationRef.current);
    void updatePreferences({ sessionSeconds: seconds });
    if (!task || isStartingRef.current) return;
    // Asks once in the app's life, before the clock starts, so no session time is spent on it.
    isStartingRef.current = true;
    await offerEndAlert().catch(() => {});
    // The chosen ambience is already playing; the session keeps it until it ends.
    sessionSetup.close();
    router.push({
      pathname: '/timer',
      params: { projectId: task.projectId, taskId: task.taskId, seconds: String(seconds) },
    });
  }, [offerEndAlert, router, task]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  const isValid = durationSec >= MIN_SESSION_SEC;

  return (
    <Animated.View
      style={[styles.layer, { opacity: progress }]}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'yes' : 'no-hide-descendants'}
      accessibilityViewIsModal={visible}
    >
      <FittingScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
        ]}
      >
        <Animated.View
          style={[
            styles.card,
            { maxWidth: Math.min(width - 32, 520), transform: [{ translateY }] },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerLabel}>{t('session.focusSession')}</Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
            >
              <X size={24} color="rgba(255,255,255,0.5)" />
            </TouchableOpacity>
          </View>

          <Text style={styles.taskTitle} numberOfLines={2} accessibilityRole="header">
            {task?.title}
          </Text>

          {/* Duration */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('session.duration')}</Text>
            </View>

            <View style={styles.presetRow}>
              {PRESET_MINUTES.map((minutes) => {
                const isActive = durationSec === minutes * 60;
                return (
                  <TouchableOpacity
                    key={minutes}
                    style={[styles.preset, isActive && styles.presetActive]}
                    onPress={() => handlePreset(minutes)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                  >
                    <Text
                      style={[styles.presetText, isActive && styles.presetTextActive]}
                      maxFontSizeMultiplier={1.6}
                    >
                      {t('session.durationOption', { count: minutes })}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.wheels}>
              <DurationWheels
                value={durationSec}
                onChange={chooseDuration}
                onTurning={(seconds) => {
                  durationRef.current = seconds;
                }}
                maxHours={MAX_HOURS}
              />
            </View>
            <Text style={styles.hint}>
              {isValid
                ? t('focusMode.endsAt', {
                    time: formatWallClock(new Date(now + durationSec * 1000), is24Hour),
                  })
                : t('session.minDuration')}
            </Text>
          </View>

          {/* Ambience */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('session.sound')}</Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.trackRow}
            >
              <TrackChip
                label={t('session.mute')}
                active={trackId === null}
                onPress={() => handleTrackSelect(null)}
                icon={<VolumeX size={16} color="rgba(255,255,255,0.8)" />}
              />
              {AUDIO_TRACKS.map((track) => (
                <TrackChip
                  key={track.id}
                  label={t(`audio.tracks.${track.id}.name`)}
                  hint={t(`audio.tracks.${track.id}.description`)}
                  active={trackId === track.id}
                  onPress={() => handleTrackSelect(track.id)}
                  icon={<SoundArt track={track} size={24} radius={8} isPlaying={false} />}
                  accent={track.color}
                />
              ))}
            </ScrollView>
          </View>

          <StartButton onPress={() => void handleStart()} disabled={!isValid} />
        </Animated.View>
      </FittingScrollView>
    </Animated.View>
  );
}

type TrackChipProps = {
  label: string;
  /** What the sound is like, and whether it needs headphones. */
  hint?: string;
  active: boolean;
  onPress: () => void;
  icon: React.ReactNode;
  accent?: string;
};

function TrackChip({ label, hint, active, onPress, icon, accent = '#8B5CF6' }: TrackChipProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.trackChip, active && { borderColor: accent, backgroundColor: `${accent}26` }]}
      accessibilityRole="button"
      accessibilityHint={hint}
      accessibilityState={{ selected: active }}
    >
      {icon}
      <Text style={[styles.trackText, active && styles.trackTextActive]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  behind: {
    flex: 1,
  },
  layer: {
    ...StyleSheet.absoluteFill,
    zIndex: 200,
    backgroundColor: 'rgba(3, 3, 10, 0.88)',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  card: {
    width: '100%',
    alignSelf: 'center',
    backgroundColor: '#1B1B27',
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 1,
  },
  taskTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 24,
    lineHeight: 28,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 1,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  preset: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  presetActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderColor: 'rgba(139, 92, 246, 0.5)',
  },
  presetText: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  presetTextActive: {
    color: '#C4B5FD',
  },
  wheels: {
    marginTop: 12,
  },
  hint: {
    marginTop: 12,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  trackRow: {
    gap: 8,
    paddingRight: 4,
  },
  trackChip: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  trackText: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
    maxWidth: 160,
  },
  trackTextActive: {
    color: '#FFFFFF',
  },
  startButton: {
    width: '100%',
    minHeight: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
  },
  startButtonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
  },
  startButtonTextDisabled: {
    color: 'rgba(255, 255, 255, 0.4)',
  },
  startButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
