import { localDateKey } from '../time/calendar';

export type ReminderTime = { kind: 'soon' | 'evening' | 'morning'; at: number };

const HOUR = 60 * 60 * 1000;
const FIVE_MINUTES = 5 * 60 * 1000;
// Someone awake at two in the morning calls the coming daylight "tomorrow", whatever the date is.
const DAY_STARTS = 5;

function onTheHour(now: Date, days: number, hour: number): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour).getTime();
}

/**
 * The moments on offer: two or three, so that putting something off is not a form to fill in.
 * None is at night, and an evening that has nearly begun is not offered as something ahead.
 */
export function reminderTimes(now: Date): ReminderTime[] {
  const hour = now.getHours();
  const times: ReminderTime[] = [];

  const soon = Math.ceil((now.getTime() + HOUR) / FIVE_MINUTES) * FIVE_MINUTES;
  if (hour >= DAY_STARTS && soon <= onTheHour(now, 0, 22)) times.push({ kind: 'soon', at: soon });

  const evening = onTheHour(now, 0, 20);
  if (hour >= DAY_STARTS && evening - now.getTime() > 1.5 * HOUR) {
    times.push({ kind: 'evening', at: evening });
  }

  times.push({ kind: 'morning', at: onTheHour(now, hour < DAY_STARTS ? 0 : 1, 10) });
  return times;
}

export function isSameDay(at: number, now: number): boolean {
  return localDateKey(at) === localDateKey(now);
}
