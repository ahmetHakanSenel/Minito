import { daysBefore } from '../time/calendar';
import type { FocusSessionRecord } from './sessionStore';

/**
 * Twelve weeks of plausible focus sessions, for screenshots and for working on the insights
 * screen without first living through twelve weeks of it. Development builds only: nothing in a
 * release calls this.
 *
 * The history is generated, not random: a fixed seed gives the same weeks every time, so two
 * screenshots taken a day apart still show the same person. It reads like someone settling into
 * the app: active on more days as the weeks go on, working in the late morning and early
 * afternoon, reaching for the phone less often, finishing most of what they start.
 */

export const DEMO_ID_PREFIX = 'demo-';

const MINUTE_MS = 60_000;

// Start hours, weighted. Late morning and early afternoon, with the odd evening session.
const START_HOURS = [9, 9, 10, 10, 10, 11, 11, 14, 14, 15, 15, 15, 16, 16, 20];
// Timer lengths people pick most: the 25-minute default, then 45 and 15.
const TIMER_MINUTES = [25, 25, 25, 25, 45, 45, 15, 15];

/** mulberry32: a small, well-mixed generator; the seed alone decides the sequence. */
function generator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isDemoSession(session: { id: string }): boolean {
  return session.id.startsWith(DEMO_ID_PREFIX);
}

export function buildDemoSessions({
  now,
  projectIds,
  days = 84,
  seed = 7,
}: {
  now: number;
  /** Planner projects to attribute timed sessions to, most-worked-on first. */
  projectIds: string[];
  days?: number;
  seed?: number;
}): FocusSessionRecord[] {
  const random = generator(seed);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  // Most of the work goes to the first project, less to each one after it.
  const projectFor = (): string | undefined => {
    if (projectIds.length === 0 || random() > 0.75) return undefined;
    const roll = random();
    const index = roll < 0.5 ? 0 : roll < 0.8 ? 1 : 2;
    return projectIds[Math.min(index, projectIds.length - 1)];
  };

  const sessions: FocusSessionRecord[] = [];
  for (let ago = days - 1; ago >= 0; ago--) {
    const day = daysBefore(now, ago);
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    // From about one day in three at the start to four days in five by the end.
    const habit = 0.35 + 0.45 * (1 - ago / days);
    if (random() > habit * (weekend ? 0.55 : 1)) continue;

    const count = 1 + (random() < 0.5 ? 1 : 0) + (random() < 0.2 ? 1 : 0);
    const hours = new Set<number>();
    while (hours.size < count) hours.add(pick(START_HOURS));

    for (const hour of [...hours].sort((a, b) => a - b)) {
      const start = new Date(day);
      start.setHours(hour, Math.floor(random() * 40), 0, 0);

      const timed = random() < 0.8;
      let minutes: number;
      let completed = true;
      if (timed) {
        minutes = pick(TIMER_MINUTES);
        if (random() < 0.12) {
          completed = false;
          minutes = Math.round(minutes * (0.4 + random() * 0.5));
        }
      } else {
        minutes = 8 + Math.floor(random() * 13);
      }

      const endedAt = start.getTime() + minutes * MINUTE_MS;
      // Today's sessions are the ones already over.
      if (endedAt > now) continue;

      // Picking the phone up gets rarer as the weeks go on.
      const pickupChance = 0.1 + 0.45 * (ago / days);
      const pickupCount = timed
        ? (random() < pickupChance ? 1 : 0) + (random() < pickupChance / 3 ? 1 : 0)
        : 0;

      sessions.push({
        id: `${DEMO_ID_PREFIX}${endedAt}`,
        endedAt,
        durationSec: minutes * 60,
        pickupCount,
        completed,
        source: timed ? 'timer' : 'steps',
        projectId: timed ? projectFor() : undefined,
        stepsCompleted: timed ? undefined : 3 + Math.floor(random() * 3),
      });
    }
  }
  return sessions;
}
