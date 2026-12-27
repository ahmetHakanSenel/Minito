import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeArea } from '../layout/SafeArea';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { playChime } from '../../lib/audio/chime';
import { describeDuration } from '../../lib/time/describeDuration';
import { haptics } from '../../lib/ui/haptics';
import { useAnnounce } from '../../lib/ui/useAnnounce';
import { ConfettiAnimation } from '../ConfettiAnimation';
import { SuccessIcon } from '../SuccessIcon';

type SessionCompleteProps = {
  durationSec: number;
  title: string;
  /** It ran out just now, on this screen; otherwise the phone has already said so. */
  isFresh: boolean;
  /** Never put down for something else. Worth saying; the opposite is not. */
  wasUndisturbed: boolean;
  onTaskDone: () => void;
  onLater: () => void;
  onMore: () => void;
};

/** The end of a timed session: what was done, and the three things that can come next. */
export function SessionComplete({
  durationSec,
  title,
  isFresh,
  wasUndisturbed,
  onTaskDone,
  onLater,
  onMore,
}: SessionCompleteProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!isFresh) return;
    playChime();
    haptics.success();
    // Once, as the screen appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const duration = describeDuration(t, durationSec);
  // The countdown made way for this screen without anyone pressing anything.
  useAnnounce(`${t('timer.timeUp')}. ${duration}`);

  return (
    <View style={styles.root}>
      {isFresh ? <ConfettiAnimation visible /> : null}
      <SafeArea style={styles.root} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Animated.View
            entering={ZoomIn.springify().damping(12).mass(0.8).stiffness(150)}
            style={styles.icon}
          >
            <SuccessIcon />
          </Animated.View>

          <Animated.View entering={FadeIn.delay(60).duration(220)}>
            <Text style={styles.title} accessibilityRole="header">
              {duration}
            </Text>
            {title ? (
              <Text style={styles.subtitle}>{t('sessionComplete.subtitle', { task: title })}</Text>
            ) : null}
            {wasUndisturbed ? (
              <Text style={styles.note}>{t('sessionComplete.undisturbed')}</Text>
            ) : null}
          </Animated.View>

          <Animated.View entering={FadeIn.delay(120).duration(220)} style={styles.actions}>
            {/* The step may have been deleted on another device while the session ran. */}
            {title ? (
              <TouchableOpacity
                style={[styles.button, styles.primary]}
                onPress={onTaskDone}
                accessibilityRole="button"
              >
                <Text style={styles.buttonText}>{t('sessionComplete.taskDone')}</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={[styles.button, styles.secondary]}
              onPress={() => {
                haptics.press();
                onMore();
              }}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>{t('sessionComplete.more')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.button}
              onPress={() => {
                haptics.tap();
                onLater();
              }}
              accessibilityRole="button"
            >
              <Text style={[styles.buttonText, styles.quiet]}>{t('sessionComplete.later')}</Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </SafeArea>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    // Centred while it fits, scrollable once it does not.
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  icon: {
    alignItems: 'center',
    marginBottom: 44,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    textAlign: 'center',
    color: '#FFFFFF',
  },
  subtitle: {
    marginTop: 10,
    fontSize: 17,
    lineHeight: 25,
    textAlign: 'center',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  note: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: 'rgba(255, 255, 255, 0.5)',
  },
  actions: {
    marginTop: 44,
    gap: 10,
  },
  button: {
    minHeight: 54,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: '#8B5CF6',
  },
  secondary: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  quiet: {
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.65)',
  },
});
