import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useCaps } from '../../lib/i18n/caps';
import type { WeekProgress } from '../../lib/stats/sessionStore';

type WeekProgressCardProps = { week: WeekProgress };

// Noon, so the weekday is right whatever the clock did that night. Three letters, not one: in
// Turkish a single letter stands for Sunday, Monday and Thursday alike.
const weekdayOf = (date: string, language: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(language, { weekday: 'short' });

/** What got done this week. Quiet days are simply empty: no streak to break, nothing to make up. */
export function WeekProgressCard({ week }: WeekProgressCardProps) {
  const { t, i18n } = useTranslation();
  const caps = useCaps();
  const figures = [
    { value: week.steps, label: t('stats.week.steps', { count: week.steps }) },
    { value: week.plans, label: t('stats.week.plans', { count: week.plans }) },
    { value: week.activeDays, label: t('stats.week.activeDays', { count: week.activeDays }) },
  ].filter((figure) => figure.value > 0);

  return (
    <Animated.View entering={FadeIn.duration(220)} style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        {caps(t('stats.week.title'))}
      </Text>
      <View style={styles.figures}>
        {figures.map(({ value, label }) => (
          <View
            key={label}
            style={styles.figure}
            accessible
            accessibilityLabel={`${value} ${label}`}
          >
            <Text style={styles.value}>{value}</Text>
            <Text style={styles.label}>{label}</Text>
          </View>
        ))}
      </View>
      {/* The number of active days above already says this to a screen reader. */}
      <View
        style={styles.days}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {week.days.map(({ date, isActive }) => (
          <View key={date} style={styles.day}>
            <View style={[styles.dot, isActive && styles.dotActive]} />
            <Text style={styles.weekday}>{weekdayOf(date, i18n.language)}</Text>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
    marginBottom: 16,
    padding: 20,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  title: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.2,
  },
  figures: {
    flexDirection: 'row',
    marginTop: 16,
  },
  figure: {
    flex: 1,
  },
  value: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
  },
  label: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 13,
    marginTop: 2,
  },
  days: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  day: {
    alignItems: 'center',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  dotActive: {
    backgroundColor: '#34D399',
  },
  weekday: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 11,
    marginTop: 6,
  },
});
