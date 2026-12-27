import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { describeDuration } from '../../lib/time/describeDuration';
import { LivingAuraOrb } from './LivingAuraOrb';

// Two hours in a week fills the picture. There is no more to reach for beyond that.
const FULL_SEC = 2 * 60 * 60;

/** The time given to focus this week, and a picture that grows with it. A fact, not a grade. */
export function FocusedTime({ seconds }: { seconds: number }) {
  const { t } = useTranslation();
  // Past the first minute the seconds are noise.
  const shown = seconds >= 60 ? Math.round(seconds / 60) * 60 : seconds;
  return (
    <View style={styles.root}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <LivingAuraOrb strength={seconds / FULL_SEC} />
      </View>
      <View accessible style={styles.words}>
        <Text style={styles.value}>{describeDuration(t, shown)}</Text>
        <Text style={styles.label}>{t('stats.focusedThisWeek')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    // The picture fades out long before its edges, so its box may overlap its neighbours.
    marginTop: -24,
    paddingBottom: 28,
  },
  words: {
    alignItems: 'center',
    marginTop: -32,
  },
  value: {
    fontSize: 28,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  label: {
    marginTop: 4,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
});
