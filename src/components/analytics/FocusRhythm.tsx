import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatHour } from '../../lib/time/duration';
import { useIs24Hour } from '../../lib/time/useIs24Hour';
import { InsightCard } from './InsightCard';

const HOURS_PER_BAR = 3;
const BAR_AREA = 96;

type FocusRhythmProps = {
  /** Focus minutes for each of the day's 24 hours. */
  hourly: { hour: number; focusMinutes: number }[];
  /** Enough sessions on enough days to call it a rhythm. */
  isKnown: boolean;
};

/** The hours of the day someone tends to focus in. Until that is known, it says so. */
export function FocusRhythm({ hourly, isKnown }: FocusRhythmProps) {
  const { t } = useTranslation();
  const is24Hour = useIs24Hour();
  const bars = useMemo(
    () =>
      Array.from({ length: 24 / HOURS_PER_BAR }, (_, bar) => ({
        start: bar * HOURS_PER_BAR,
        minutes: hourly
          .filter(({ hour }) => Math.floor(hour / HOURS_PER_BAR) === bar)
          .reduce((sum, { focusMinutes }) => sum + focusMinutes, 0),
      })),
    [hourly]
  );

  if (!isKnown) {
    return (
      <InsightCard title={t('stats.focusRhythm')}>
        <Text style={styles.text}>{t('stats.rhythmLater')}</Text>
      </InsightCard>
    );
  }

  const most = Math.max(...bars.map((bar) => bar.minutes), 1);
  const peak = bars.find((bar) => bar.minutes === most) ?? bars[0];
  const hour = (value: number) => formatHour(value % 24, is24Hour);

  return (
    <InsightCard title={t('stats.focusRhythm')}>
      {/* The sentence says what the picture shows, so the picture is not read out. */}
      <Text style={styles.answer}>
        {t('stats.mostFocused', { from: hour(peak.start), to: hour(peak.start + HOURS_PER_BAR) })}
      </Text>
      <View
        style={styles.bars}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {bars.map(({ start, minutes }) => (
          <View key={start} style={styles.slot}>
            <View style={styles.track}>
              <View
                style={[
                  styles.bar,
                  { height: minutes === 0 ? 3 : Math.max(8, (minutes / most) * BAR_AREA) },
                  minutes === 0 && styles.barEmpty,
                  minutes === most && styles.barPeak,
                ]}
              />
            </View>
            <Text style={styles.hour} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {start % 6 === 0 ? hour(start) : ' '}
            </Text>
          </View>
        ))}
      </View>
    </InsightCard>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  answer: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 20,
  },
  bars: {
    flexDirection: 'row',
    gap: 8,
  },
  slot: {
    flex: 1,
    alignItems: 'center',
  },
  track: {
    height: BAR_AREA,
    alignSelf: 'stretch',
    justifyContent: 'flex-end',
  },
  bar: {
    borderRadius: 6,
    backgroundColor: 'rgba(139, 92, 246, 0.45)',
  },
  barEmpty: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  barPeak: {
    backgroundColor: '#A78BFA',
  },
  hour: {
    marginTop: 8,
    // Wider than its own bar: the slots without a label lend it their room.
    width: 48,
    textAlign: 'center',
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.55)',
  },
});
