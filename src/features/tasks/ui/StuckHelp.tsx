import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { STUCK_REASONS, type StuckReason } from '../../../lib/api/breakTask';
import { haptics } from '../../../lib/ui/haptics';
import { useAnnounce } from '../../../lib/ui/useAnnounce';

type StuckHelpProps = {
  disabled?: boolean;
  /** Resolves when the step has been replaced, or the person has been taken elsewhere. */
  onPick: (reason: StuckReason) => Promise<void>;
};

/**
 * The way out of a step that is not working, short of leaving the app.
 *
 * It stays a quiet line until pressed, because a step that offers four ways to fail before it has
 * been read invites them. It then asks one thing, why, since the answer is what decides the help.
 */
export function StuckHelp({ disabled = false, onPick }: StuckHelpProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  useAnnounce(isWorking ? t('stuck.working') : null);

  const handlePick = async (reason: StuckReason) => {
    haptics.press();
    setIsWorking(true);
    try {
      await onPick(reason);
    } finally {
      setIsWorking(false);
      setIsOpen(false);
    }
  };

  if (isWorking) {
    return (
      <View style={styles.working} accessibilityLiveRegion="polite">
        <ActivityIndicator size="small" color="#C4B5FD" />
        <Text style={styles.workingText}>{t('stuck.working')}</Text>
      </View>
    );
  }

  if (!isOpen) {
    return (
      <TouchableOpacity
        onPress={() => {
          haptics.tap();
          setIsOpen(true);
        }}
        disabled={disabled}
        style={styles.toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: false, disabled }}
      >
        <Text style={styles.toggleText}>{t('stuck.button')}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <Animated.View entering={FadeIn.duration(180)} style={styles.panel}>
      <Text style={styles.question}>{t('stuck.question')}</Text>
      {STUCK_REASONS.map((reason) => (
        <TouchableOpacity
          key={reason}
          onPress={() => void handlePick(reason)}
          disabled={disabled}
          style={styles.reason}
          activeOpacity={0.7}
          accessibilityRole="button"
        >
          <Text style={styles.reasonText}>{t(`stuck.reasons.${reason}`)}</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity
        onPress={() => setIsOpen(false)}
        style={styles.toggle}
        accessibilityRole="button"
      >
        <Text style={styles.toggleText}>{t('stuck.cancel')}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    minHeight: 48,
    marginTop: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    color: 'rgba(255,255,255,0.60)',
    fontSize: 14,
    fontWeight: '600',
  },
  panel: {
    marginTop: 18,
    gap: 8,
  },
  question: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 14,
    marginBottom: 2,
  },
  reason: {
    minHeight: 48,
    borderRadius: 15,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  reasonText: {
    color: '#E4E4E7',
    fontSize: 15,
  },
  working: {
    minHeight: 48,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  workingText: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 14,
  },
});
