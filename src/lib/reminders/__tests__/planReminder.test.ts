import { cancelReminder, scheduleReminder } from '../../notifications/reminder';
import {
  clearPlanReminder,
  dropReminderOfOtherPlan,
  readPlanReminder,
  setPlanReminder,
} from '../planReminder';

const mockFiles = new Map<string, unknown>();
jest.mock('../../notifications/reminder', () => ({
  scheduleReminder: jest.fn(async () => {}),
  cancelReminder: jest.fn(async () => {}),
}));
jest.mock('../../storage/accountStore', () => ({
  accountKey: (file: string) => `${file}-me`,
  readAccountJson: async (_: string, key: string) => mockFiles.get(key) ?? null,
}));
jest.mock('../../storage/jsonStore', () => ({
  readJson: async (key: string) => mockFiles.get(key) ?? null,
  writeJson: async (key: string, value: unknown) => Boolean(mockFiles.set(key, value)),
  removeJson: async (key: string) => void mockFiles.delete(key),
}));

const thesis = { taskId: 'thesis', input: 'Write my thesis' };
const dishes = { taskId: 'dishes', input: 'Do the dishes' };

beforeEach(() => {
  mockFiles.clear();
  jest.clearAllMocks();
});

it('belongs to the plan it was set for', async () => {
  await setPlanReminder(thesis, 1000);
  expect(scheduleReminder).toHaveBeenCalledWith(1000);
  expect(await readPlanReminder(thesis)).toBe(1000);
  expect(await readPlanReminder(dishes)).toBeNull();
});

it('is dropped when another plan takes over, and kept while its own goes on', async () => {
  await setPlanReminder(thesis, 1000);
  await dropReminderOfOtherPlan(thesis);
  expect(cancelReminder).not.toHaveBeenCalled();
  await dropReminderOfOtherPlan(dishes);
  expect(cancelReminder).toHaveBeenCalled();
  expect(await readPlanReminder(thesis)).toBeNull();
});

it('takes down the notification even when nothing is on file', async () => {
  await clearPlanReminder();
  expect(cancelReminder).toHaveBeenCalled();
});
