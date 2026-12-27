const MINUTE = 60;
const HOUR = 60 * MINUTE;

export type OpensIn = { unit: 'minutes' | 'hours'; count: number };

/**
 * How long until a limit opens, in words a person can plan around. Always rounded up: coming back
 * at the promised time and being refused again is worse than having waited a little longer.
 */
export function opensIn(seconds: number): OpensIn {
  const minutes = Math.max(1, Math.ceil(seconds / MINUTE));
  return minutes < 60
    ? { unit: 'minutes', count: minutes }
    : { unit: 'hours', count: Math.ceil(seconds / HOUR) };
}
