import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../../components/feedback/Dialog';
import {
  arrivesOnTime,
  cancelStepEnd,
  notificationAccess,
  openOnTimeSettings,
  requestNotificationAccess,
} from '../../lib/notifications/sessionEnd';
import { getPreferences, updatePreferences } from '../../lib/storage/preferencesStore';

/**
 * "Tell me when the time is up" as a setting. It is on only if both the person and the phone say
 * so: a switch that shows on while the system blocks it would be a promise nobody keeps.
 */
export function useEndAlert() {
  const { t } = useTranslation();
  const dialog = useDialog();
  const [isAvailable, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [isOnTime, setOnTime] = useState(true);
  // Someone who only sets reminders uses the notifications too, with the switch above off.
  const [isAllowed, setAllowed] = useState(false);

  useEffect(() => {
    const read = async () => {
      const access = await notificationAccess();
      setAvailable(access !== 'unavailable');
      setOnTime(arrivesOnTime());
      setAllowed(access === 'granted');
      setEnabled(access === 'granted' && getPreferences().endAlert === true);
    };
    const refresh = () => void read().catch(() => {});
    refresh();
    // Coming back from the system settings, where the answer may just have changed.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, []);

  const update = useCallback(
    async (next: boolean) => {
      if (!next) {
        setEnabled(false);
        await updatePreferences({ endAlert: false });
        // The timer of a step may still be counting behind this screen.
        await cancelStepEnd();
        return;
      }
      if ((await notificationAccess()) === 'blocked') {
        const goThere = await dialog.confirm({
          title: t('notifications.blockedTitle'),
          message: t('notifications.blockedText'),
          confirmLabel: t('notifications.openSettings'),
          cancelLabel: t('common.cancel'),
        });
        if (!goThere) return;
        await updatePreferences({ endAlert: true });
        await Linking.openSettings();
        return;
      }
      const granted = await requestNotificationAccess();
      setEnabled(granted);
      setAllowed(granted);
      await updatePreferences({ endAlert: granted });
    },
    [dialog, t]
  );

  return { isAvailable, enabled, setEnabled: update, isAllowed, isOnTime, openOnTimeSettings };
}

/**
 * The one time Minito brings it up itself: as the first session starts, when the use of it is
 * plain. Once answered it is not asked again; the switch stays in Settings.
 */
export function useOfferEndAlert(): () => Promise<void> {
  const { t } = useTranslation();
  const dialog = useDialog();
  return useCallback(async () => {
    if (getPreferences().endAlert !== null) return;
    const access = await notificationAccess();
    if (access === 'unavailable') return;
    if (access === 'granted') {
      await updatePreferences({ endAlert: true });
      return;
    }
    const wanted =
      access === 'askable' &&
      (await dialog.ask({
        title: t('notifications.offerTitle'),
        message: t('notifications.offerText'),
        confirmLabel: t('notifications.offerYes'),
        cancelLabel: t('notifications.offerNo'),
      }));
    if (wanted === null) return;
    await updatePreferences({ endAlert: wanted && (await requestNotificationAccess()) });
  }, [dialog, t]);
}

/**
 * Android may hold the notification back for minutes unless the person allows exact alarms, on a
 * settings page of its own. Asked until it is answered, and only of someone who has just set a reminder, or whose
 * session has just ended while they were elsewhere: they use the notification, it is no idea.
 */
export function useOfferOnTime(): () => Promise<void> {
  const { t } = useTranslation();
  const dialog = useDialog();
  return useCallback(async () => {
    if (getPreferences().onTimeOffered || arrivesOnTime()) return;
    if ((await notificationAccess()) !== 'granted') return;
    const wanted = await dialog.ask({
      title: t('notifications.onTimeTitle'),
      message: t('notifications.onTimeText'),
      confirmLabel: t('notifications.openSettings'),
      cancelLabel: t('notifications.onTimeNo'),
    });
    if (wanted === null) return;
    await updatePreferences({ onTimeOffered: true });
    if (wanted) openOnTimeSettings();
  }, [dialog, t]);
}
