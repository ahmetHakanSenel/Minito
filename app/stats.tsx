import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { ArrowLeft, BarChart3 } from 'lucide-react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import {
  FocusCalendar,
  FocusedTime,
  FocusRhythm,
  ProjectTime,
  WeekProgressCard,
} from '../src/components';
import { useProjects } from '../src/context/ProjectContext';
import { EmptyState } from '../src/components/feedback/EmptyState';
import {
  getFocusSessions,
  aggregateHourly,
  aggregateDaily,
  aggregateByProject,
  focusedThisWeek,
  hasRhythm,
  summarizeWeek,
  type FocusSessionRecord,
} from '../src/lib/stats/sessionStore';
import { haptics } from '../src/lib/ui/haptics';
import { homeMenu } from '../src/lib/ui/homeMenu';
import { goBack, goHome } from '../src/lib/ui/navigation';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ANALYTICS SCREEN — computed from real recorded sessions only
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const MAX_PROJECTS = 5;

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

export default function AnalyticsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { projects } = useProjects();
  const [sessions, setSessions] = useState<FocusSessionRecord[]>([]);

  // Reload whenever the screen regains focus so fresh sessions appear
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      getFocusSessions()
        .then((loaded) => {
          if (!cancelled) setSessions(loaded);
        })
        // An unreadable history leaves the empty state, which is the honest thing to show.
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const hourlyData = useMemo(() => aggregateHourly(sessions), [sessions]);
  const activityData = useMemo(() => aggregateDaily(sessions), [sessions]);
  const focusedSec = useMemo(() => focusedThisWeek(sessions), [sessions]);
  const isRhythmKnown = useMemo(() => hasRhythm(sessions), [sessions]);
  const week = useMemo(() => summarizeWeek(sessions), [sessions]);

  const projectTimes = useMemo(() => {
    const minutesByProject = aggregateByProject(sessions);
    return projects
      .map((p) => ({
        id: p.id,
        title: p.title,
        color: p.color,
        focusMinutes: Math.round(minutesByProject.get(p.id) ?? 0),
      }))
      .filter((p) => p.focusMinutes > 0)
      .sort((a, b) => b.focusMinutes - a.focusMinutes)
      .slice(0, MAX_PROJECTS);
  }, [sessions, projects]);

  const hasTimedData = useMemo(
    () => sessions.some((s) => s.source === 'timer' && s.durationSec > 0),
    [sessions]
  );

  const handleStart = () => {
    homeMenu.close();
    goHome(router);
  };

  const handleBack = () => {
    haptics.tap();
    goBack(router);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <Animated.View entering={FadeIn.duration(200)} style={styles.header}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
        >
          <ArrowLeft size={24} color="#FFFFFF" strokeWidth={1.8} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('stats.title')}</Text>
        <View style={styles.backButton} />
      </Animated.View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* First, and for everyone: finishing a plan is what the app is for. */}
        {week.activeDays > 0 && <WeekProgressCard week={week} />}

        {hasTimedData && (
          <>
            {/* Everything from here on is measured in minutes, so it needs timed sessions. */}
            {focusedSec > 0 && <FocusedTime seconds={focusedSec} />}
            <FocusRhythm hourly={hourlyData} isKnown={isRhythmKnown} />
            <FocusCalendar daily={activityData} />
            {projectTimes.length > 0 && <ProjectTime projects={projectTimes} />}
          </>
        )}

        {!hasTimedData && week.activeDays > 0 && (
          <Text style={styles.timedHint}>{t('stats.timedHint')}</Text>
        )}

        {/* Honest empty state — no fabricated charts */}
        {!hasTimedData && week.activeDays === 0 && (
          <EmptyState
            icon={BarChart3}
            title={t('stats.emptyTitle')}
            description={t('stats.emptyText')}
            action={{ label: t('stats.emptyAction'), onPress: handleStart }}
          />
        )}

        {/* Bottom padding */}
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    letterSpacing: 0.5,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  timedHint: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    paddingHorizontal: 16,
    marginTop: 8,
  },
});
