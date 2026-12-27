import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { weeksToShow } from '../../lib/stats/sessionStore';
import { InsightCard } from './InsightCard';

const GAP = 5;

type FocusCalendarProps = {
  /** Focus minutes per day, today first. */
  daily: { date: string; focusMinutes: number }[];
};

/** The days someone focused on. It counts those; the others are only the paper it is drawn on. */
export function FocusCalendar({ daily }: FocusCalendarProps) {
  const { t } = useTranslation();
  const weeks = weeksToShow(daily);

  const { rows, most, activeDays } = useMemo(() => {
    const days = daily.slice(0, weeks * 7).reverse();
    return {
      rows: Array.from({ length: weeks }, (_, week) => days.slice(week * 7, week * 7 + 7)),
      most: Math.max(...days.map((day) => day.focusMinutes), 1),
      activeDays: days.filter((day) => day.focusMinutes > 0).length,
    };
  }, [daily, weeks]);

  if (weeks === 0) return null;

  return (
    <InsightCard title={t('stats.focusDays')}>
      <Text style={styles.answer}>{t('stats.focusDaysCount', { count: activeDays, weeks })}</Text>
      <View
        style={styles.grid}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {/* A week to a row, today at the end of the last one. */}
        {rows.map((week) => (
          <View key={week[0].date} style={styles.week}>
            {week.map(({ date, focusMinutes }) => (
              <View
                key={date}
                style={[
                  styles.day,
                  focusMinutes > 0 && {
                    backgroundColor: `rgba(167, 139, 250, ${0.4 + 0.6 * (focusMinutes / most)})`,
                  },
                ]}
              />
            ))}
          </View>
        ))}
      </View>
    </InsightCard>
  );
}

const styles = StyleSheet.create({
  answer: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 20,
  },
  grid: {
    gap: GAP,
  },
  week: {
    flexDirection: 'row',
    gap: GAP,
  },
  day: {
    flex: 1,
    height: 18,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
});
