import { usageRepository } from '../../../repositories/usageRepository';
import { clearAccountFiles, setStorageAccount } from '../../storage/accountStore';
import { sendUsage, setUsageReports, trackUsage, type UsageEvent } from '../usageEvents';

jest.mock('../../storage/jsonStore', () => {
  const files = new Map<string, unknown>();
  return {
    readJson: jest.fn(async (key: string) => files.get(key) ?? null),
    writeJson: jest.fn(async (key: string, value: unknown) => {
      files.set(key, value);
      return true;
    }),
    removeJson: jest.fn(async (key: string) => void files.delete(key)),
    __files: files,
  };
});
jest.mock('expo-crypto', () => {
  let count = 0;
  return { randomUUID: () => `id-${(count += 1)}` };
});
jest.mock('../../../repositories/usageRepository', () => ({
  usageRepository: { record: jest.fn() },
}));

const { __files: files } = jest.requireMock<{ __files: Map<string, unknown> }>(
  '../../storage/jsonStore'
);
const record = jest.mocked(usageRepository.record);
const waiting = (user = 'a') => (files.get(`usage-events-${user}`) ?? []) as UsageEvent[];
const names = (events: UsageEvent[]) => events.map(({ name }) => name);

beforeEach(() => {
  files.clear();
  record.mockReset().mockResolvedValue(undefined);
  setStorageAccount('a');
});

describe('trackUsage', () => {
  it('keeps a name, a time and where the steps came from, and nothing else', async () => {
    await trackUsage('first_step_seen', 'example');
    expect(waiting()).toEqual([
      {
        id: expect.any(String),
        name: 'first_step_seen',
        source: 'example',
        occurred_at: expect.stringMatching(/^\d{4}-\d\d-\d\dT.*Z$/),
      },
    ]);
  });

  it('loses none of the events that come at the same moment', async () => {
    await Promise.all([
      trackUsage('first_step_done', 'plan'),
      trackUsage('plan_finished', 'plan'),
      trackUsage('app_opened'),
    ]);
    expect(names(waiting())).toEqual(['first_step_done', 'plan_finished', 'app_opened']);
  });

  it('notes nothing while nobody is signed in', async () => {
    setStorageAccount(null);
    await trackUsage('app_opened');
    expect(files.size).toBe(0);
  });

  it('keeps only the latest when nothing ever gets through', async () => {
    for (let i = 0; i < 205; i += 1) await trackUsage('app_opened');
    await trackUsage('plan_finished');
    expect(waiting()).toHaveLength(200);
    expect(waiting().at(-1)?.name).toBe('plan_finished');
  });
});

describe('sendUsage', () => {
  it('sends everything in batches and forgets what arrived', async () => {
    for (let i = 0; i < 60; i += 1) await trackUsage('app_opened');
    await sendUsage();
    expect(record.mock.calls.map(([batch]) => batch.length)).toEqual([50, 10]);
    expect(waiting()).toEqual([]);
  });

  it('keeps the batch when it does not get through, under the same ids', async () => {
    await trackUsage('app_opened');
    const before = waiting();
    record.mockRejectedValueOnce(new Error('offline'));
    await sendUsage();
    expect(waiting()).toEqual(before);
    await sendUsage();
    expect(record).toHaveBeenLastCalledWith(before);
    expect(waiting()).toEqual([]);
  });

  it('keeps an event that is noted while a batch is on its way', async () => {
    await trackUsage('app_opened');
    record.mockImplementationOnce(() => trackUsage('first_step_done', 'plan'));
    record.mockRejectedValueOnce(new Error('offline'));
    await sendUsage();
    expect(names(waiting())).toEqual(['first_step_done']);
  });

  it('never sends one person’s events as another', async () => {
    await trackUsage('app_opened');
    const sending = sendUsage();
    setStorageAccount('b');
    await sending;
    expect(record).not.toHaveBeenCalled();
    expect(waiting('a')).toHaveLength(1);
  });
});

describe('switching reports off', () => {
  it('throws away what was waiting and notes nothing more', async () => {
    await trackUsage('app_opened');
    await setUsageReports(false);
    await trackUsage('plan_finished', 'plan');
    await sendUsage();
    expect(waiting()).toEqual([]);
    expect(record).not.toHaveBeenCalled();

    await setUsageReports(true);
    await trackUsage('app_opened');
    expect(waiting()).toHaveLength(1);
  });
});

it('goes from the phone with the account', async () => {
  await trackUsage('app_opened');
  await clearAccountFiles('a');
  expect(files.has('usage-events-a')).toBe(false);
});
