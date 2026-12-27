import { setStorageAccount } from '../accountStore';
import { loadAiConsent, saveAiConsent } from '../aiConsentStore';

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

beforeEach(() => files.clear());

describe('AI consent', () => {
  it('is unanswered at first, then what the person last said', async () => {
    setStorageAccount('a');
    await expect(loadAiConsent()).resolves.toBeNull();

    await saveAiConsent('granted');
    await expect(loadAiConsent()).resolves.toBe('granted');

    await saveAiConsent('declined');
    await expect(loadAiConsent()).resolves.toBe('declined');
  });

  it('never carries over to the next account on the phone', async () => {
    setStorageAccount('a');
    await saveAiConsent('granted');

    setStorageAccount('b');
    await expect(loadAiConsent()).resolves.toBeNull();
  });

  it('treats a damaged file, or nobody signed in, as no answer', async () => {
    setStorageAccount('a');
    files.set('ai-consent-a', { answer: 'yes' });
    await expect(loadAiConsent()).resolves.toBeNull();

    setStorageAccount(null);
    await saveAiConsent('granted');
    await expect(loadAiConsent()).resolves.toBeNull();
  });
});
