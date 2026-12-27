import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { describeDuration } from '../../lib/time/describeDuration';
import { InsightCard } from './InsightCard';

type ProjectTimeProps = {
  /** Most time first. */
  projects: { id: string; title: string; color: string; focusMinutes: number }[];
};

/** Where the time went, each project in the colour it has in the planner. */
export function ProjectTime({ projects }: ProjectTimeProps) {
  const { t } = useTranslation();
  const most = Math.max(...projects.map((project) => project.focusMinutes), 1);
  return (
    <InsightCard title={t('stats.projects')}>
      <View style={styles.rows}>
        {projects.map(({ id, title, color, focusMinutes }) => (
          <View key={id} accessible>
            <View style={styles.words}>
              <Text style={styles.name} numberOfLines={1}>
                {title}
              </Text>
              <Text style={styles.time}>{describeDuration(t, focusMinutes * 60)}</Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.bar,
                  { backgroundColor: color, width: `${Math.max(4, (focusMinutes / most) * 100)}%` },
                ]}
              />
            </View>
          </View>
        ))}
      </View>
    </InsightCard>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: 18,
  },
  words: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
    marginBottom: 8,
  },
  name: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  time: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  bar: {
    height: '100%',
    borderRadius: 3,
  },
});
