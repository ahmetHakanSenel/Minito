import { requireOptionalNativeModule } from 'expo-modules-core';

type ExactAlarmsModule = { isAllowed: () => boolean; openSettings: () => void };

/** Null on iOS, which is always on time, and in a build made before the module was added. */
export const exactAlarms = requireOptionalNativeModule<ExactAlarmsModule>('ExactAlarms');
