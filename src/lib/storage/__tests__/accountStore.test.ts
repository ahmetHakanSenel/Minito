import { readJson, removeJson, writeJson } from '../jsonStore';
import { accountKey, clearAccountFiles, readAccountJson, setStorageAccount } from '../accountStore';

jest.mock('../jsonStore', () => {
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

const { __files: files } = jest.requireMock<{ __files: Map<string, unknown> }>('../jsonStore');
const FILE = 'active-session';

beforeEach(() => {
  files.clear();
  jest.clearAllMocks();
});

describe('accountKey', () => {
  it('names a file per account, and none while nobody is signed in', () => {
    setStorageAccount('a');
    expect(accountKey(FILE)).toBe('active-session-a');
    setStorageAccount(null);
    expect(accountKey(FILE)).toBeNull();
  });
});

describe('the shared file from before accounts were separated', () => {
  it('goes to the first account that asks, and to nobody after that', async () => {
    files.set(FILE, { input: 'taxes' });

    await expect(readAccountJson(FILE, 'active-session-a')).resolves.toEqual({ input: 'taxes' });
    await expect(readAccountJson(FILE, 'active-session-b')).resolves.toBeNull();
    await expect(readAccountJson(FILE, 'active-session-a')).resolves.toEqual({ input: 'taxes' });
  });

  it('is kept when the copy could not be written', async () => {
    files.set(FILE, { input: 'taxes' });
    jest.mocked(writeJson).mockResolvedValueOnce(false);

    await readAccountJson(FILE, 'active-session-a');
    expect(removeJson).not.toHaveBeenCalled();
    await expect(readJson(FILE)).resolves.toEqual({ input: 'taxes' });
  });
});

describe('clearAccountFiles', () => {
  it('removes one account and leaves the other', async () => {
    files.set('active-session-a', 1).set('focus-sessions-a', 1).set('focus-sessions-b', 1);
    await clearAccountFiles('a');
    expect([...files.keys()]).toEqual(['focus-sessions-b']);
  });
});
