import type { TFunction } from 'i18next';
import { splitDuration } from './duration';

/** A length in words. Sessions can be set to the second, so 30 seconds must not become "1 minute". */
export function describeDuration(t: TFunction, durationSec: number): string {
  const { hours, minutes, seconds } = splitDuration(durationSec);
  if (hours > 0) {
    return minutes > 0
      ? t('duration.hoursMinutes', { hours, minutes })
      : t('duration.hours', { count: hours });
  }
  if (minutes > 0) {
    return seconds > 0
      ? t('duration.minutesSeconds', { minutes, seconds })
      : t('duration.minutes', { count: minutes });
  }
  return t('duration.seconds', { count: seconds });
}
