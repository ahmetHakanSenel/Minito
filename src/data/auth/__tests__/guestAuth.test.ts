import { isGuestSignInEnabled } from '../guestAuth';

jest.mock('../../supabase/client', () => ({ isBackendConfigured: true }));

const fetchMock = jest.fn();

beforeEach(() => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon';
  global.fetch = fetchMock;
  fetchMock.mockReset();
});

const answer = (body: unknown, ok = true) => ({ ok, json: async () => body });

describe('isGuestSignInEnabled', () => {
  it('follows the setting on the server', async () => {
    fetchMock.mockResolvedValueOnce(answer({ external: { anonymous_users: true } }));
    await expect(isGuestSignInEnabled()).resolves.toBe(true);
    fetchMock.mockResolvedValueOnce(answer({ external: { anonymous_users: false } }));
    await expect(isGuestSignInEnabled()).resolves.toBe(false);
  });

  it('offers nothing when the server gives no usable answer', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    await expect(isGuestSignInEnabled()).resolves.toBe(false);
    fetchMock.mockResolvedValueOnce(answer({}, false));
    await expect(isGuestSignInEnabled()).resolves.toBe(false);
    fetchMock.mockResolvedValueOnce(answer({}));
    await expect(isGuestSignInEnabled()).resolves.toBe(false);
  });
});
