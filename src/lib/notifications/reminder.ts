import { Platform } from 'react-native';
import i18n from '../i18n/config';
import { notifications } from './native';

export const REMINDER_ID = 'plan-reminder';
const CHANNEL = 'plan-reminder';

export async function scheduleReminder(at: number): Promise<void> {
  const api = notifications();
  if (!api) return;
  if (Platform.OS === 'android') {
    await api.setNotificationChannelAsync(CHANNEL, {
      name: i18n.t('reminder.channel'),
      importance: api.AndroidImportance.HIGH,
      lockscreenVisibility: api.AndroidNotificationVisibility.PUBLIC,
    });
  }
  // The same identifier: a new moment replaces the old one.
  await api.cancelScheduledNotificationAsync(REMINDER_ID);
  await api.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    // No task name: this is read on a locked screen, by whoever is near the phone.
    content: {
      title: i18n.t('reminder.pushTitle'),
      body: i18n.t('reminder.pushBody'),
      sound: true,
    },
    trigger: { type: api.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
  });
}

export async function cancelReminder(): Promise<void> {
  const api = notifications();
  if (!api) return;
  await api.cancelScheduledNotificationAsync(REMINDER_ID);
  await api.dismissNotificationAsync(REMINDER_ID);
}

/** Calls back when the reminder is pressed, also when that press is what started the app. */
export function onReminderPressed(callback: () => void): () => void {
  const api = notifications();
  if (!api) return () => {};
  const handle = (id: string | undefined) => {
    if (id !== REMINDER_ID) return;
    // Otherwise the same press would be answered again the next time a screen asks.
    api.clearLastNotificationResponse();
    callback();
  };
  handle(api.getLastNotificationResponse()?.notification.request.identifier);
  const subscription = api.addNotificationResponseReceivedListener((response) =>
    handle(response.notification.request.identifier)
  );
  return () => subscription.remove();
}
