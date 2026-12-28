import { AppState, Platform } from 'react-native';
import { exactAlarms } from '../../../modules/exact-alarms';
import i18n from '../i18n/config';
import { getPreferences } from '../storage/preferencesStore';
import { describeDuration } from '../time/describeDuration';
import { notifications } from './native';
import { REMINDER_ID } from './reminder';

/**
 * Tells someone who left the app that their time is up, if they asked for it: the time of a focus
 * session, or the time they set for one step. The one other notification is the reminder of an
 * unfinished plan, in reminder.ts; Minito sends nothing else.
 *
 * The phone holds the appointment, not the app: it is kept with Minito closed or the phone
 * restarted. While the app is in front it stays quiet, because the timer rings by itself.
 */

const SESSION_ID = 'session-end';
export const STEP_ID = 'step-end';
const SOUND = 'session_end.wav';
// Android fixes a channel's sound when it is created, so sound on and sound off are two channels.
const CHANNELS = { chime: 'session-end-chime', silent: 'session-end-silent' } as const;

export type NotificationAccess = 'granted' | 'askable' | 'blocked' | 'unavailable';

export async function notificationAccess(): Promise<NotificationAccess> {
  const api = notifications();
  if (!api) return 'unavailable';
  const { granted, canAskAgain } = await api.getPermissionsAsync();
  return granted ? 'granted' : canAskAgain ? 'askable' : 'blocked';
}

/** Whether the phone will deliver it at the moment itself rather than when it suits the phone. */
export function arrivesOnTime(): boolean {
  return exactAlarms?.isAllowed() ?? true;
}

export function openOnTimeSettings(): void {
  exactAlarms?.openSettings();
}

async function openChannels(api: NonNullable<ReturnType<typeof notifications>>): Promise<void> {
  if (Platform.OS !== 'android') return;
  const shared = {
    importance: api.AndroidImportance.HIGH,
    vibrationPattern: [0, 180, 140, 180],
    lockscreenVisibility: api.AndroidNotificationVisibility.PUBLIC,
  };
  await api.setNotificationChannelAsync(CHANNELS.chime, {
    ...shared,
    name: i18n.t('notifications.sessionEnd'),
    sound: SOUND,
  });
  await api.setNotificationChannelAsync(CHANNELS.silent, {
    ...shared,
    name: i18n.t('notifications.sessionEndSilent'),
    sound: null,
  });
}

/** Asks the system. On Android 13 and later the question appears only once there is a channel. */
export async function requestNotificationAccess(): Promise<boolean> {
  const api = notifications();
  if (!api) return false;
  await openChannels(api);
  const { granted } = await api.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return granted;
}

// One after another: pausing right after adding time must not lose to the slower of the two.
let lastChange: Promise<void> = Promise.resolve();
function inOrder(change: () => Promise<void>): Promise<void> {
  // A phone that refuses the appointment still has a working timer on its screen.
  lastChange = lastChange.then(change).catch(() => {});
  return lastChange;
}

/** Makes the appointment, or moves the one there is. */
function schedule(id: string, endsAt: number, body: () => string): Promise<void> {
  return inOrder(async () => {
    const api = notifications();
    if (!api || !getPreferences().endAlert) return;
    await api.cancelScheduledNotificationAsync(id);
    if (endsAt <= Date.now()) return;
    const withSound = getPreferences().chime;
    await openChannels(api);
    await api.scheduleNotificationAsync({
      identifier: id,
      content: {
        title: i18n.t('notifications.timeUp'),
        // No task name: this is read on a locked screen, by whoever is near the phone.
        body: body(),
        sound: withSound ? SOUND : false,
      },
      trigger: {
        type: api.SchedulableTriggerInputTypes.DATE,
        date: endsAt,
        channelId: withSound ? CHANNELS.chime : CHANNELS.silent,
      },
    });
  });
}

export const scheduleSessionEnd = (endsAt: number, durationSec: number): Promise<void> =>
  schedule(SESSION_ID, endsAt, () =>
    i18n.t('notifications.focused', { duration: describeDuration(i18n.t, durationSec) })
  );

export const scheduleStepEnd = (endsAt: number): Promise<void> =>
  schedule(STEP_ID, endsAt, () => i18n.t('notifications.stepTimeUp'));

/** Paused, over or left: nothing to announce, and an announcement already made is taken down. */
function cancel(id: string): Promise<void> {
  return inOrder(async () => {
    const api = notifications();
    // Out of sight, the announcement may be the only thing that says the time is up.
    if (!api || AppState.currentState !== 'active') return;
    await api.cancelScheduledNotificationAsync(id);
    await api.dismissNotificationAsync(id);
  });
}

export const cancelSessionEnd = (): Promise<void> => cancel(SESSION_ID);
export const cancelStepEnd = (): Promise<void> => cancel(STEP_ID);

let isStepTimerOnScreen = false;

/** A step timer goes on when its plan is closed, and then nothing on the screen rings for it. */
export function setStepTimerOnScreen(isOnScreen: boolean): void {
  isStepTimerOnScreen = isOnScreen;
}

/** Called once at launch. */
export function keepQuietInForeground(): void {
  notifications()?.setNotificationHandler({
    // A timer on the screen rings by itself; what is not there has nothing else to speak for it.
    handleNotification: async ({ request }) => {
      const isUnseenStep = request.identifier === STEP_ID && !isStepTimerOnScreen;
      const isShown = request.identifier === REMINDER_ID || isUnseenStep;
      return {
        shouldShowBanner: isShown,
        shouldShowList: isShown,
        shouldPlaySound: isUnseenStep && getPreferences().chime,
        shouldSetBadge: false,
      };
    },
  });
}
