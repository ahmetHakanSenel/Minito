import { readPlanReminder } from '../../reminders/planReminder';
import { loadActiveSession } from '../activeSessionStore';

const HOUR = 60 * 60 * 1000;
let mockSession: unknown;
jest.mock('../../reminders/planReminder', () => ({ readPlanReminder: jest.fn() }));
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
