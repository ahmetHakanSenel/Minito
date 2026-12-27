import { planRestoration, type RunningSession } from '../runningSession';

jest.mock('../../storage/accountStore', () => ({}));
jest.mock('../../storage/jsonStore', () => ({}));

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const session = (changes: Partial<RunningSession> = {}): RunningSession => ({
  projectId: 'p',
  taskId: 't',
  total: 25 * 60,
  endsAt: NOW + 10 * MINUTE,
  pausedLeftMs: null,
  savedAt: NOW - 15 * MINUTE,
  ...changes,
});

describe('planRestoration', () => {
  it('goes on with a session that is still running', () => {
    expect(planRestoration(session(), NOW).kind).toBe('resume');
  });

  it('shows the ending to someone who comes back soon after it', () => {
    expect(planRestoration(session({ endsAt: NOW - 5 * MINUTE }), NOW).kind).toBe('resume');
  });

  it('counts a session that ended long ago, at the time it ended, without bringing it up', () => {
    const endsAt = NOW - 9 * 60 * MINUTE;
    expect(planRestoration(session({ endsAt }), NOW)).toEqual({
      kind: 'record',
      durationSec: 25 * 60,
      endedAt: endsAt,
      completed: true,
    });
  });

  it('keeps a short pause, and counts what was done before one that never ended', () => {
    const paused = { pausedLeftMs: 5 * MINUTE, endsAt: 0 };
    expect(planRestoration(session({ ...paused, savedAt: NOW - 20 * MINUTE }), NOW).kind).toBe(
      'resume'
    );
    const savedAt = NOW - 10 * 60 * MINUTE;
    expect(planRestoration(session({ ...paused, savedAt }), NOW)).toEqual({
      kind: 'record',
      durationSec: 20 * 60,
      endedAt: savedAt,
      completed: false,
    });
  });

  it('forgets a pause within the first minute', () => {
    const early = session({
      pausedLeftMs: 25 * MINUTE - 20_000,
      savedAt: NOW - 24 * 60 * MINUTE,
    });
    expect(planRestoration(early, NOW).kind).toBe('none');
  });

  it('does not trust a damaged record or a clock that was set back', () => {
    expect(planRestoration(null, NOW).kind).toBe('none');
    expect(planRestoration({ total: 10 } as RunningSession, NOW).kind).toBe('none');
    expect(planRestoration(session({ total: Number.NaN }), NOW).kind).toBe('none');
    expect(planRestoration(session({ endsAt: NOW + 26 * 60 * MINUTE }), NOW).kind).toBe('none');
  });
});
