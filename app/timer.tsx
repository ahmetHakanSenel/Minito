import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../src/components/feedback/Dialog';
import {
  FocusTimer,
  type FocusTimerClock,
  type FocusTimerResult,
} from '../src/components/timer/FocusTimer';
import { SessionComplete } from '../src/components/timer/SessionComplete';
import { useAudioContext } from '../src/context';
import { useProjects } from '../src/context/ProjectContext';
import { useOfferOnTime } from '../src/features/settings/useEndAlert';
import { clearRunningSession, saveRunningSession } from '../src/lib/focus/runningSession';
import { getPreferences } from '../src/lib/storage/preferencesStore';
import { cancelSessionEnd, scheduleSessionEnd } from '../src/lib/notifications/sessionEnd';
import { recordFocusSession } from '../src/lib/stats/sessionStore';
import { trackUsage } from '../src/lib/usage/usageEvents';
import { goBack } from '../src/lib/ui/navigation';

export { RouteErrorBoundary as ErrorBoundary } from '../src/components/feedback/RouteErrorBoundary';

const DEFAULT_SECONDS = 25 * 60;
const MORE_SECONDS = 5 * 60;
// The app may need a moment to notice that the time was up while it was being looked at.
const FRESH_MS = 5_000;

type Ending = FocusTimerResult & { endedAway: boolean; isFresh: boolean; wasUndisturbed: boolean };

/**
 * A timed focus session on one planner task. A screen of its own rather than a sheet over the
 * planner: a sheet is a separate window on Android, which can neither hide the system bars nor be
 * turned on its side reliably.
 */
export default function TimerScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const dialog = useDialog();
  const params = useLocalSearchParams<{
    projectId: string;
    taskId: string;
    seconds: string;
    /** Only for a session that outlived the app: when it ends, or what was left as it paused. */
    endsAt?: string;
    pausedLeftMs?: string;
  }>();
  const { projects, completeTaskById } = useProjects();
  const { endSession } = useAudioContext();
  const task = projects
    .find((project) => project.id === params.projectId)
    ?.tasks.find((candidate) => candidate.id === params.taskId);
  const title = task?.title ?? '';

  // Each round is a fresh countdown: the first one, then as many "five more minutes" as wanted.
  const [round, setRound] = useState(() => ({
    id: 0,
    seconds: Number.parseInt(params.seconds ?? '', 10) || DEFAULT_SECONDS,
    from: params.endsAt
      ? {
          endsAt: Number(params.endsAt),
          pausedLeftMs: params.pausedLeftMs ? Number(params.pausedLeftMs) : null,
        }
      : undefined,
  }));
  const [result, setResult] = useState<Ending | null>(null);

  // Someone who used the phone for something else did pick it up, sensor or no sensor.
  const wasAwayRef = useRef(round.from !== undefined);
  // The last time spent elsewhere. A restored session was elsewhere until this screen opened.
  const [openedAt] = useState(() => Date.now());
  const awayRef = useRef<{ from: number; until: number | null } | null>(
    round.from ? { from: 0, until: openedAt } : null
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        wasAwayRef.current = true;
        awayRef.current = { from: Date.now(), until: null };
      } else if (state === 'active' && awayRef.current?.until === null) {
        awayRef.current.until = Date.now();
      }
    });
    return () => subscription.remove();
  }, []);

  // The session is on disk and in the phone's diary for as long as it runs, and in neither once
  // this screen is gone. Being closed by the system skips the cleanup, which is the whole point.
  const handleClock = useCallback(
    ({ total, endsAt, pausedLeftMs }: FocusTimerClock) => {
      void saveRunningSession({
        projectId: params.projectId,
        taskId: params.taskId,
        total,
        endsAt,
        pausedLeftMs,
        savedAt: Date.now(),
      });
      if (pausedLeftMs === null) void scheduleSessionEnd(endsAt, total);
      else void cancelSessionEnd();
    },
    [params.projectId, params.taskId]
  );
  const forget = useCallback(() => {
    void clearRunningSession();
    void cancelSessionEnd();
  }, []);
  useEffect(() => forget, [forget]);

  // However the screen is left, the sound that was playing before the session comes back.
  useEffect(() => () => void endSession(), [endSession]);

  // A second tap before the screen is gone would go back twice, past the planner.
  const hasLeftRef = useRef(false);
  const leave = useCallback(() => {
    if (hasLeftRef.current) return;
    hasLeftRef.current = true;
    goBack(router);
  }, [router]);

  const handleEnd = useCallback(
    (ended: FocusTimerResult) => {
      forget();
      // Insights are fed by what happened, finished or not.
      void recordFocusSession({
        ...ended,
        source: 'timer',
        projectId: params.projectId,
        taskId: params.taskId,
      }).catch(() =>
        dialog.alert({ title: t('common.error'), message: t('errors.sessionNotSaved') })
      );
      // A session someone walked out of is counted, and the screen simply goes back to the plan.
      if (ended.completed) {
        void trackUsage('session_finished');
        // Someone who comes back right after the end has had the notification already, so the
        // time of the end decides this and not how long ago it was.
        const away = awayRef.current;
        const endedAway =
          away !== null &&
          ended.endedAt >= away.from &&
          (away.until === null || ended.endedAt <= away.until);
        const isFresh = !endedAway && Date.now() - ended.endedAt < FRESH_MS;
        setResult({
          ...ended,
          isFresh,
          endedAway,
          wasUndisturbed: ended.pickupCount === 0 && !wasAwayRef.current,
        });
      } else leave();
    },
    [dialog, forget, leave, params.projectId, params.taskId, t]
  );

  const offerOnTime = useOfferOnTime();
  useEffect(() => {
    if (result?.endedAway && getPreferences().endAlert) void offerOnTime().catch(() => {});
  }, [offerOnTime, result]);

  useEffect(() => {
    if (!result) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      leave();
      return true;
    });
    return () => subscription.remove();
  }, [result, leave]);

  if (result) {
    return (
      <View style={styles.complete}>
        <SessionComplete
          durationSec={result.durationSec}
          title={title}
          isFresh={result.isFresh}
          wasUndisturbed={result.wasUndisturbed}
          onTaskDone={() => {
            completeTaskById(params.projectId, params.taskId);
            leave();
          }}
          onMore={() => {
            wasAwayRef.current = false;
            setRound((current) => ({ id: current.id + 1, seconds: MORE_SECONDS, from: undefined }));
            setResult(null);
          }}
          onLater={leave}
        />
      </View>
    );
  }

  return (
    <FocusTimer
      key={round.id}
      durationSec={round.seconds}
      title={title}
      from={round.from}
      onClock={handleClock}
      onEnd={handleEnd}
      onCancel={leave}
    />
  );
}

const styles = StyleSheet.create({
  complete: {
    flex: 1,
    backgroundColor: '#050510',
  },
});
