import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { planRestoration, takeRunningSession } from '../../lib/focus/runningSession';
import { cancelSessionEnd } from '../../lib/notifications/sessionEnd';
import { recordFocusSession } from '../../lib/stats/sessionStore';
import { trackUsage } from '../../lib/usage/usageEvents';

/**
 * Picks up a timed session that the app did not live to see the end of: opens the timer where it
 * would be by now, or quietly counts a session that finished long ago.
 */
export function useRestoreRunningSession(isSignedIn: boolean): void {
  const router = useRouter();
  useEffect(() => {
    if (!isSignedIn) return;
    const restore = async () => {
      const session = await takeRunningSession();
      const plan = planRestoration(session, Date.now());
      // Nothing goes on, so nothing may ring for it either.
      if (plan.kind !== 'resume') void cancelSessionEnd();
      if (plan.kind === 'none' || !session) return;
      const { projectId, taskId } = session;
      if (plan.kind === 'record') {
        const { kind: _, ...ended } = plan;
        await recordFocusSession({ ...ended, projectId, taskId, source: 'timer', pickupCount: 0 });
        if (ended.completed) void trackUsage('session_finished');
        return;
      }
      router.push({
        pathname: '/timer',
        params: {
          projectId,
          taskId,
          seconds: String(session.total),
          endsAt: String(session.endsAt),
          ...(session.pausedLeftMs !== null && { pausedLeftMs: String(session.pausedLeftMs) }),
        },
      });
    };
    // A session that cannot be read back is not worth a broken launch.
    restore().catch(() => {});
  }, [isSignedIn, router]);
}
