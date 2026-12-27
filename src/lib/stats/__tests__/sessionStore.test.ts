import {
  aggregateDaily,
  aggregateHourly,
  focusedThisWeek,
  getFocusSessions,
  hasRhythm,
  recordFocusSession,
  summarizeWeek,
  weeksToShow,
  type FocusSessionRecord,
} from '../sessionStore';
import { setStorageAccount } from '../../storage/accountStore';

// A store whose reads and writes each take a turn of the event loop, the way real I/O does. That
// is what lets two appends interleave: both read before either has written.
jest.mock('../../storage/jsonStore', () => {
  const files = new Map<string, string>();
  const tick = () => new Promise((resolve) => setImmediate(resolve));
  return {
    readJson: async (key: string) => {
      await tick();
      const text = files.get(key);
      return text === undefined ? null : JSON.parse(text);
    },
    writeJson: async (key: string, value: unknown) => {
      await tick();
      files.set(key, JSON.stringify(value));
      return true;
    },
    removeJson: async (key: string) => {
      await tick();
      files.delete(key);
    },
    __files: files,
  };
});

beforeEach(() => setStorageAccount('user-1'));

describe('focus history per account', () => {
  const timer = { pickupCount: 0, completed: true, source: 'timer' } as const;
  const durations = async () => (await getFocusSessions()).map((s) => s.durationSec);

  it('does not show one account the history of another', async () => {
    setStorageAccount('ayse');
    await recordFocusSession({ durationSec: 61, ...timer });
    setStorageAccount('mehmet');
    expect(await durations()).toEqual([]);
    setStorageAccount('ayse');
    expect(await durations()).toEqual([61]);
  });

  it('keeps a session with the account that did it, even if they sign out at once', async () => {
    setStorageAccount('zeynep');
    const recording = recordFocusSession({ durationSec: 62, ...timer });
    setStorageAccount('can');
    await recording;

    expect(await durations()).toEqual([]);
    setStorageAccount('zeynep');
    expect(await durations()).toEqual([62]);
  });

  it('records nothing while nobody is signed in', async () => {
    setStorageAccount(null);
    await recordFocusSession({ durationSec: 63, ...timer });
    expect(await durations()).toEqual([]);
  });
});

describe('recordFocusSession', () => {
  // Appending is read, add, write. Two appends that overlap would each read the same list and
  // the second write would erase the first record without a trace.
  it('keeps every session when two are recorded at once', async () => {
    await Promise.all([
      recordFocusSession({ durationSec: 60, pickupCount: 0, completed: true, source: 'timer' }),
      recordFocusSession({ durationSec: 120, pickupCount: 1, completed: false, source: 'timer' }),
    ]);

    const durations = (await getFocusSessions()).map((s) => s.durationSec).sort((a, b) => a - b);
    expect(durations).toEqual([60, 120]);
  });

  // Appends wait for each other, so one that fails must not leave every later one waiting
  // behind it for ever.
  it('keeps recording after an append has failed', async () => {
    const store = jest.requireMock('../../storage/jsonStore') as {
      __files: Map<string, string>;
      writeJson: (key: string, value: unknown) => Promise<boolean>;
    };
    store.__files.clear();
    const working = store.writeJson;
    store.writeJson = async () => {
      throw new Error('disk full');
    };

    await expect(
      recordFocusSession({ durationSec: 30, pickupCount: 0, completed: true, source: 'steps' })
    ).rejects.toThrow('disk full');

    store.writeJson = working;
    await recordFocusSession({ durationSec: 45, pickupCount: 0, completed: true, source: 'steps' });

    expect((await getFocusSessions()).map((s) => s.durationSec)).toEqual([45]);
  });
});

function session(over: Partial<FocusSessionRecord> = {}): FocusSessionRecord {
  return {
    id: Math.random().toString(36).slice(2),
    endedAt: Date.now() - 60_000,
    durationSec: 25 * 60,
    pickupCount: 0,
    completed: true,
    source: 'timer',
    ...over,
  };
}

describe('focusedThisWeek', () => {
  it('adds up timed focus over the last seven days, finished or not', () => {
    expect(
      focusedThisWeek([
        session({ durationSec: 25 * 60 }),
        session({ durationSec: 8 * 60, completed: false, pickupCount: 9 }),
      ])
    ).toBe(33 * 60);
  });

  it('leaves out step flows, which are untimed, and anything older', () => {
    const stepFlow = session({ source: 'steps', durationSec: 600 });
    const lastMonth = session({ endedAt: Date.now() - 30 * 24 * 60 * 60 * 1000 });
    expect(focusedThisWeek([stepFlow, lastMonth])).toBe(0);
  });
});

describe('hasRhythm', () => {
  const daysAgo = (days: number) => session({ endedAt: Date.now() - days * 24 * 60 * 60 * 1000 });

  it('claims nothing from one busy afternoon', () => {
    expect(hasRhythm([])).toBe(false);
    expect(hasRhythm(Array.from({ length: 8 }, () => session()))).toBe(false);
  });

  it('speaks once there are five sessions on three days', () => {
    const sessions = [daysAgo(0), daysAgo(0), daysAgo(2), daysAgo(2), daysAgo(4)];
    expect(hasRhythm(sessions)).toBe(true);
    expect(hasRhythm(sessions.slice(1))).toBe(false);
    expect(hasRhythm(sessions.map((s) => ({ ...s, source: 'steps' as const })))).toBe(false);
  });
});

describe('weeksToShow', () => {
  const daily = (activeDaysAgo: number) =>
    Array.from({ length: 84 }, (_, i) => ({ focusMinutes: i === activeDaysAgo ? 20 : 0 }));

  it('starts after the first week and goes back to the first active day', () => {
    expect(weeksToShow(daily(0))).toBe(0);
    expect(weeksToShow(daily(6))).toBe(0);
    expect(weeksToShow(daily(7))).toBe(2);
    expect(weeksToShow(daily(40))).toBe(6);
    expect(weeksToShow(daily(83))).toBe(12);
  });
});

describe('the heatmap and the focus rhythm', () => {
  const at = (iso: string) => new Date(iso).getTime();
  const ended = (iso: string, minutes: number): FocusSessionRecord => ({
    id: iso,
    endedAt: at(iso),
    durationSec: minutes * 60,
    pickupCount: 0,
    completed: true,
    source: 'timer',
  });

  // Finished at half past one in the morning, local time. In UTC that is still the day before,
  // and that is where it used to be counted.
  it('files a late-night session under the day it was on the wall', () => {
    const days = aggregateDaily([ended('2026-10-02T01:30:00', 40)], 3, at('2026-10-02T09:00:00'));

    expect(days[0]).toEqual({ date: '2026-10-02', focusMinutes: 40 });
    expect(days[1]).toEqual({ date: '2026-10-01', focusMinutes: 0 });
  });

  it('names today by the local date, even in the small hours', () => {
    const days = aggregateDaily([], 1, at('2026-10-02T00:30:00'));
    expect(days[0].date).toBe('2026-10-02');
  });

  it('counts a session in each hour it covered, not all at once when it ended', () => {
    const hours = aggregateHourly(
      [ended('2026-10-02T11:10:00', 90)],
      14,
      at('2026-10-02T12:00:00')
    );
    const minutesAt = (hour: number) => hours.find((h) => h.hour === hour)!.focusMinutes;

    expect(minutesAt(9)).toBe(20);
    expect(minutesAt(10)).toBe(60);
    expect(minutesAt(11)).toBe(10);
    expect(hours.reduce((sum, h) => sum + h.focusMinutes, 0)).toBe(90);
  });

  it('leaves out sessions older than the window', () => {
    const hours = aggregateHourly(
      [ended('2026-09-01T10:30:00', 30)],
      14,
      at('2026-10-02T12:00:00')
    );
    expect(hours.every((h) => h.focusMinutes === 0)).toBe(true);
  });

  // Step flows are recorded with no duration; they must not add time to any hour.
  it('adds nothing for a session with no duration', () => {
    const hours = aggregateHourly([ended('2026-10-02T10:30:00', 0)], 14, at('2026-10-02T12:00:00'));
    expect(hours.every((h) => h.focusMinutes === 0)).toBe(true);
  });
});

describe('summarizeWeek', () => {
  // Just after midnight, where a day counted in hours or in UTC would come out wrong.
  const now = new Date(2026, 11, 25, 0, 30).getTime();
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();
  const plan = (endedAt: number, stepsCompleted: number): FocusSessionRecord => ({
    id: String(endedAt),
    endedAt,
    durationSec: 0,
    pickupCount: 0,
    completed: true,
    source: 'steps',
    stepsCompleted,
  });

  it('counts finished plans, which carry no minutes', () => {
    const week = summarizeWeek([plan(at(24, 23), 4), plan(at(24, 9), 3), plan(at(20, 12), 5)], now);

    expect(week).toMatchObject({ steps: 12, plans: 3, activeDays: 2 });
    expect(week.days.map((day) => day.isActive)).toEqual([
      false,
      true,
      false,
      false,
      false,
      true,
      false,
    ]);
  });

  it('covers seven local days ending today, and nothing before them', () => {
    const week = summarizeWeek([plan(at(18, 23), 4)], now);

    expect(week.days[0].date).toBe('2026-12-19');
    expect(week.days[6].date).toBe('2026-12-25');
    expect(week).toMatchObject({ steps: 0, plans: 0, activeDays: 0 });
  });

  it('counts a timed session as an active day, not as a plan', () => {
    const timed: FocusSessionRecord = {
      ...plan(at(23, 10), 0),
      source: 'timer',
      durationSec: 1500,
    };

    expect(summarizeWeek([timed], now)).toMatchObject({ steps: 0, plans: 0, activeDays: 1 });
  });
});
