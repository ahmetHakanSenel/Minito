import { requireOptionalNativeModule } from 'expo-modules-core';

type NotificationsModule = typeof import('expo-notifications');

let loaded: NotificationsModule | null | undefined;

/**
 * expo-notifications, or null in a build made before it was added. Importing it there throws while
 * the bundle loads, which would take the whole app down over a missing extra.
 */
export function notifications(): NotificationsModule | null {
  if (loaded === undefined) {
    loaded = requireOptionalNativeModule('ExpoNotificationScheduler')
      ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- only once it is known to be there
        (require('expo-notifications') as NotificationsModule)
      : null;
  }
  return loaded;
}
