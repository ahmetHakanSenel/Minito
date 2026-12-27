import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../../../components/feedback/Dialog';
import { scheduleReminder } from '../../../lib/notifications/reminder';
import {
  arrivesOnTime,
  notificationAccess,
  requestNotificationAccess,
} from '../../../lib/notifications/sessionEnd';
import {
  clearPlanReminder,
  readPlanReminder,
  setPlanReminder,
} from '../../../lib/reminders/planReminder';
import { isSameDay } from '../../../lib/reminders/reminderTimes';
import type { ActiveSession } from '../../../lib/storage/activeSessionStore';
import { trackUsage } from '../../../lib/usage/usageEvents';
import { useOfferOnTime } from '../../settings/useEndAlert';

type Due = { at: number; isToday: boolean };
const dueAt = (at: number): Due => ({ at, isToday: isSameDay(at, Date.now()) });

/** Goes to the phone's settings, and is done once the person is back. */
async function visitSettings(): Promise<void> {
  let stopListening = () => {};
  const isBack = new Promise<void>((resolve) => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') resolve();
    });
    stopListening = () => subscription.remove();
  });
  try {
    await Linking.openSettings();
    await isBack;
  } finally {
    stopListening();
  }
}

/** The reminder of the plan on the home screen: when it is due, and setting or removing it. */
export function usePlanReminder(plan: ActiveSession | null) {
  const { t } = useTranslation();
  const dialog = useDialog();
  const offerOnTime = useOfferOnTime();
  const [isAvailable, setAvailable] = useState(false);
  const [due, setDue] = useState<Due | null>(null);

  useEffect(() => {
    let cancelled = false;
    const read = async () => {
      const access = await notificationAccess();
      const at = plan ? await readPlanReminder(plan) : null;
      if (cancelled) return;
      setAvailable(access !== 'unavailable');
      setDue(at !== null && at > Date.now() ? dueAt(at) : null);
    };
    const refresh = () => void read().catch(() => {});
    refresh();
    // "Tomorrow" becomes "today", and what was due passes, while the app is in the background.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [plan]);

  // The phone keeps an alarm as loose as it was when it was set, so one that was made before the
  // person allowed exact ones is made again as they come back from the settings.
  const dueMs = due?.at;
  useEffect(() => {
    if (!dueMs || arrivesOnTime()) return undefined;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !arrivesOnTime() || dueMs <= Date.now()) return;
      subscription.remove();
      scheduleReminder(dueMs).catch(() => {});
    });
    return () => subscription.remove();
  }, [dueMs]);

  const set = useCallback(
    async (at: number) => {
      if (!plan) return;
      // The sheet has closed by now, so a reminder that was not set has to be said: silence reads
      // as a promise to remind.
      try {
        const access = await notificationAccess();
        if (access === 'blocked') {
          const goThere = await dialog.confirm({
            title: t('notifications.blockedTitle'),
            message: t('notifications.blockedText'),
            confirmLabel: t('notifications.openSettings'),
            cancelLabel: t('common.cancel'),
          });
          if (!goThere) return;
          await visitSettings();
          // The time was already chosen. With notifications allowed there is nothing left to ask.
          if ((await notificationAccess()) !== 'granted' || at <= Date.now()) return;
        } else if (access !== 'granted' && !(await requestNotificationAccess())) {
          await dialog.alert({
            title: t('reminder.failedTitle'),
            message: t('reminder.needsAccess'),
          });
          return;
        }
        await setPlanReminder(plan, at);
      } catch {
        await dialog.alert({ title: t('reminder.failedTitle'), message: t('reminder.tryAgain') });
        return;
      }
      setDue(dueAt(at));
      void trackUsage('reminder_set');
      await offerOnTime().catch(() => {});
    },
    [dialog, offerOnTime, plan, t]
  );

  const remove = useCallback(async () => {
    try {
      await clearPlanReminder();
      setDue(null);
    } catch {
      await dialog.alert({
        title: t('reminder.removeFailedTitle'),
        message: t('reminder.tryAgain'),
      });
    }
  }, [dialog, t]);

  return { isAvailable, due, set, remove };
}
