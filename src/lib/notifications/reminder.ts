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
