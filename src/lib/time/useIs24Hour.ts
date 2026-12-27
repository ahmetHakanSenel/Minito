import { useMemo } from 'react';
import { getCalendars } from 'expo-localization';

/** Whether the phone is set to the 24-hour clock. */
export function useIs24Hour(): boolean {
  return useMemo(() => getCalendars()[0]?.uses24hourClock ?? true, []);
}
