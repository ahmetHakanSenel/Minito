const mockAndroidId = jest.fn((): string | null => 'raw-android-id');
const mockKeychain = new Map<string, string>();
const mockGetItem = jest.fn(async (key: string) => mockKeychain.get(key) ?? null);

jest.mock('expo-application', () => ({ getAndroidId: () => mockAndroidId() }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: (key: string) => mockGetItem(key),
  setItemAsync: async (key: string, value: string) => void mockKeychain.set(key, value),
}));
jest.mock('expo-crypto', () => {
  const { createHash, randomUUID } = jest.requireActual('crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    randomUUID,
    digestStringAsync: async (_: string, value: string) =>
      createHash('sha256').update(value).digest('hex'),
  };
});

/** A fresh module, as after a restart of the app. */
function launch(os: 'android' | 'ios') {
  let api!: typeof import('../deviceId');
  jest.doMock('react-native', () => ({ Platform: { OS: os } }));
  jest.isolateModules(() => {
    api = jest.requireActual('../deviceId');
  });
  // The test environment loads React Native itself later on, and needs the real one.
  jest.dontMock('react-native');
  return api;
}

beforeEach(() => {
  mockKeychain.clear();
  jest.clearAllMocks();
});

describe('getDeviceId', () => {
  it('is a SHA-256 that does not contain the id of the device', async () => {
    const id = await launch('android').getDeviceId();
    expect(id).toMatch(/^[0-9a-f]{64}$/);
    expect(id).not.toContain('raw-android-id');
  });

  it('is the same after a restart', async () => {
    expect(await launch('android').getDeviceId()).toBe(await launch('android').getDeviceId());
    expect(await launch('ios').getDeviceId()).toBe(await launch('ios').getDeviceId());
  });

  it('is null, not an error, when the Keychain is locked, and is asked for again', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockGetItem.mockRejectedValueOnce(new Error('locked'));
    const { getDeviceId } = launch('ios');
    await expect(getDeviceId()).resolves.toBeNull();
    await expect(getDeviceId()).resolves.toMatch(/^[0-9a-f]{64}$/);
  });

  it('is null when Android gives no id', async () => {
    mockAndroidId.mockReturnValueOnce(null);
    await expect(launch('android').getDeviceId()).resolves.toBeNull();
  });
});
