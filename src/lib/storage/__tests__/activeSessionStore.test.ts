import { clearStepTimer } from '../../focus/stepTimer';
import { clearPlanReminder, readPlanReminder } from '../../reminders/planReminder';
import { forgetActiveSessionOf, loadActiveSession } from '../activeSessionStore';
import { removeJson } from '../jsonStore';

const HOUR = 60 * 60 * 1000;
let mockSession: unknown;
jest.mock('../../focus/stepTimer', () => ({ clearStepTimer: jest.fn(async () => {}) }));
jest.mock('../../reminders/planReminder', () => ({
  readPlanReminder: jest.fn(),
  clearPlanReminder: jest.fn(async () => {}),
}));
jest.mock('../accountStore', () => ({
  accountKey: (file: string) => file,
  readAccountJson: async () => mockSession,
}));
jest.mock('../jsonStore', () => ({ writeJson: jest.fn(), removeJson: jest.fn(async () => {}) }));

const leftHoursAgo = (hours: number) => ({
  input: 'Write my thesis',
  steps: ['Open the file'],
  currentStepIndex: 0,
  completedSteps: [],
  updatedAt: Date.now() - hours * HOUR,
});
const remindedHoursAgo = (hours: number | null) =>
  jest
    .mocked(readPlanReminder)
    .mockResolvedValue(hours === null ? null : Date.now() - hours * HOUR);

describe('loadActiveSession', () => {
  it('lets go of a plan left more than a day ago', async () => {
    mockSession = leftHoursAgo(25);
    remindedHoursAgo(null);
    expect(await loadActiveSession()).toBeNull();
  });

  it('still has the plan when its reminder arrives, however long ago it was left', async () => {
    mockSession = leftHoursAgo(26);
    remindedHoursAgo(0.1);
    expect((await loadActiveSession())?.input).toBe('Write my thesis');
  });

  it('gives a reminded plan one more day, not forever', async () => {
    mockSession = leftHoursAgo(60);
    remindedHoursAgo(25);
    expect(await loadActiveSession()).toBeNull();
  });
});

describe('forgetActiveSessionOf', () => {
  beforeEach(() => jest.clearAllMocks());

  it('leaves nothing to resume or be reminded of once the task is deleted', async () => {
    mockSession = { ...leftHoursAgo(1), taskId: 'thesis' };
    await forgetActiveSessionOf('thesis');
    expect(removeJson).toHaveBeenCalledWith('active-session');
    expect(clearPlanReminder).toHaveBeenCalled();
    expect(clearStepTimer).toHaveBeenCalled();
  });

  it('keeps the unfinished plan when another task is deleted', async () => {
    mockSession = { ...leftHoursAgo(1), taskId: 'thesis' };
    await forgetActiveSessionOf('dishes');
    expect(removeJson).not.toHaveBeenCalled();
    expect(clearPlanReminder).not.toHaveBeenCalled();
  });

  it('keeps a plan that was never saved as a task', async () => {
    mockSession = leftHoursAgo(1);
    await forgetActiveSessionOf('dishes');
    expect(removeJson).not.toHaveBeenCalled();
  });
});
