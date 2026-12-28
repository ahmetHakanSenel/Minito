import { cancelStepEnd, scheduleStepEnd } from '../../notifications/sessionEnd';
import {
  clearStepTimer,
  loadStepTimer,
  restoreStepTimer,
  saveStepTimer,
  type SavedStepTimer,
} from '../stepTimer';

let mockFile: unknown = null;
jest.mock('../../notifications/sessionEnd', () => ({
  scheduleStepEnd: jest.fn(async () => {}),
  cancelStepEnd: jest.fn(async () => {}),
}));
jest.mock('../../storage/accountStore', () => ({ accountKey: (file: string) => file }));
jest.mock('../../storage/jsonStore', () => ({
  readJson: async () => mockFile,
  writeJson: async (_key: string, data: unknown) => {
    mockFile = data;
  },
  removeJson: async () => {
    mockFile = null;
  },
}));

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const PLAN = { taskId: 'a', input: 'Tidy up' };
const saved = (changes: Partial<SavedStepTimer> = {}): SavedStepTimer => ({
  plan: 'a',
  step: 'Open the window',
  total: 10 * 60,
  endsAt: NOW + 4 * MINUTE,
  pausedLeftMs: null,
  savedAt: NOW - 6 * MINUTE,
  ...changes,
});
const restore = (changes?: Partial<SavedStepTimer>) =>
  restoreStepTimer(saved(changes), PLAN, 'Open the window', NOW);

describe('restoreStepTimer', () => {
  it('goes on with a timer that runs, and with one that was paused', () => {
    expect(restore()?.endsAt).toBe(NOW + 4 * MINUTE);
    expect(restore({ pausedLeftMs: 3 * MINUTE, endsAt: 0 })?.pausedLeftMs).toBe(3 * MINUTE);
  });

  it('rings for someone who is just back, not for one that ended long ago', () => {
    expect(restore({ endsAt: NOW - 2 * MINUTE })).not.toBeNull();
    expect(restore({ endsAt: NOW - 20 * MINUTE })).toBeNull();
  });

  it('belongs to one step of one plan', () => {
    expect(restore({ step: 'Make the bed' })).toBeNull();
    expect(restore({ plan: 'b' })).toBeNull();
  });

  it('does not trust a damaged record or a clock that was set back', () => {
    expect(restore({ total: Number.NaN })).toBeNull();
    expect(restore({ endsAt: NOW + 60 * MINUTE })).toBeNull();
  });
});

describe('the saved timer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFile = null;
  });

  it('is in the phone’s diary only while it runs', async () => {
    const endsAt = Date.now() + 5 * MINUTE;
    await saveStepTimer(PLAN, 'Step', { total: 300, endsAt, pausedLeftMs: null });
    expect(scheduleStepEnd).toHaveBeenCalledWith(endsAt);
    expect(cancelStepEnd).not.toHaveBeenCalled();

    await saveStepTimer(PLAN, 'Step', { total: 300, endsAt, pausedLeftMs: MINUTE });
    expect(cancelStepEnd).toHaveBeenCalledTimes(1);
    expect((await loadStepTimer(PLAN, 'Step'))?.pausedLeftMs).toBe(MINUTE);

    await clearStepTimer();
    expect(await loadStepTimer(PLAN, 'Step')).toBeNull();
  });

  it('is silenced when another plan takes its place', async () => {
    const endsAt = Date.now() + 5 * MINUTE;
    await saveStepTimer(PLAN, 'Step', { total: 300, endsAt, pausedLeftMs: null });
    expect(await loadStepTimer({ input: 'Other' }, 'Step')).toBeNull();
    expect(cancelStepEnd).toHaveBeenCalled();
    expect(mockFile).toBeNull();
  });
});
