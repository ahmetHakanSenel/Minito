import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { requestAppleCredential } from '../../data/auth/appleAuth';
import { requestGoogleCredential } from '../../data/auth/googleAuth';
import {
  BackendUnavailableError,
  createRecoveryClient,
  getSupabase,
  savedSession,
} from '../../data/supabase/client';
import { authRepository } from '../authRepository';

jest.mock('../../data/supabase/client', () => {
  class BackendUnavailableError extends Error {}
  const client = {
    auth: {
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signInWithIdToken: jest.fn(),
      signOut: jest.fn(),
      updateUser: jest.fn(),
      signInAnonymously: jest.fn(),
      linkIdentity: jest.fn(),
      refreshSession: jest.fn(),
      resetPasswordForEmail: jest.fn(),
      onAuthStateChange: jest.fn(),
    },
  };
  return {
    BackendUnavailableError,
    isBackendConfigured: true,
    getSupabase: jest.fn(() => client),
    createRecoveryClient: jest.fn(),
    savedSession: jest.fn(),
  };
});
jest.mock('../../data/auth/guestAuth', () => ({ isGuestSignInEnabled: jest.fn() }));
jest.mock('../../data/auth/googleAuth', () => ({
  isGoogleSignInAvailable: jest.fn(),
  requestGoogleCredential: jest.fn(),
}));
jest.mock('../../data/auth/appleAuth', () => ({
  isAppleSignInAvailable: jest.fn(),
  requestAppleCredential: jest.fn(),
}));

const auth = jest.mocked(getSupabase().auth);
const mockedGetSupabase = jest.mocked(getSupabase);
const mockedRequestGoogle = jest.mocked(requestGoogleCredential);
const mockedRequestApple = jest.mocked(requestAppleCredential);

// Supabase response types are wide; these tests only exercise the fields the repository reads.
function respond(value: unknown) {
  return value as never;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('authRepository.onSessionChange', () => {
  const old = respond({ access_token: 'expired', user: { id: 'u1' } });
  const renewed = respond({ access_token: 'fresh', user: { id: 'u1' } });
  let emit: (event: string, session: unknown) => void;

  beforeEach(() => {
    jest.useFakeTimers();
    auth.onAuthStateChange.mockImplementation((callback) => {
      emit = callback as never;
      return respond({ data: { subscription: { unsubscribe: jest.fn() } } });
    });
    jest.mocked(savedSession).mockReturnValue(old);
  });
  afterEach(() => jest.useRealTimers());

  it('opens the app with the saved session when it cannot be renewed in time', () => {
    const listener = jest.fn();
    authRepository.onSessionChange(listener);
    jest.advanceTimersByTime(1_000);
    expect(listener).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1_000);
    // Auth gives up much later and says nobody is signed in.
    emit('INITIAL_SESSION', null);
    expect(listener.mock.calls).toEqual([[old]]);

    emit('TOKEN_REFRESHED', renewed);
    expect(listener).toHaveBeenLastCalledWith(renewed);
  });

  it('waits for nothing once Auth has answered', () => {
    const listener = jest.fn();
    authRepository.onSessionChange(listener);
    emit('INITIAL_SESSION', renewed);
    jest.advanceTimersByTime(5_000);
    expect(listener.mock.calls).toEqual([[renewed]]);
  });

  it('signs out when the server refuses the saved session', () => {
    const listener = jest.fn();
    authRepository.onSessionChange(listener);
    jest.advanceTimersByTime(2_000);
    emit('SIGNED_OUT', null);
    expect(listener.mock.calls).toEqual([[old], [null]]);
  });

  it('reports nobody when no session is saved', () => {
    jest.mocked(savedSession).mockReturnValue(null);
    const listener = jest.fn();
    authRepository.onSessionChange(listener);
    jest.advanceTimersByTime(2_000);
    expect(listener).not.toHaveBeenCalled();
    emit('INITIAL_SESSION', null);
    expect(listener.mock.calls).toEqual([[null]]);
  });
});

describe('authRepository email flows', () => {
  it('maps rejected credentials to a typed error code', async () => {
    auth.signInWithPassword.mockResolvedValue(
      respond({
        data: {},
        error: new AuthApiError('Invalid login credentials', 400, 'invalid_credentials'),
      })
    );

    await expect(authRepository.signInWithEmail('a@b.co', 'secret1')).rejects.toMatchObject({
      name: 'AuthRepositoryError',
      code: 'invalid_credentials',
    });
  });

  it('treats retryable fetch failures as network errors', async () => {
    auth.signInWithPassword.mockResolvedValue(
      respond({ data: {}, error: new AuthRetryableFetchError('Failed to fetch', 0) })
    );

    await expect(authRepository.signInWithEmail('a@b.co', 'secret1')).rejects.toMatchObject({
      code: 'network',
    });
  });

  it('reports a missing backend configuration as backend_unavailable', async () => {
    mockedGetSupabase.mockImplementationOnce(() => {
      throw new BackendUnavailableError();
    });

    await expect(authRepository.signInWithEmail('a@b.co', 'secret1')).rejects.toMatchObject({
      code: 'backend_unavailable',
    });
  });

  it('maps an already registered email to user_already_exists', async () => {
    auth.signUp.mockResolvedValue(
      respond({ data: {}, error: new AuthApiError('User already registered', 422, 'email_exists') })
    );

    await expect(authRepository.signUpWithEmail('a@b.co', 'secret1', 'Hako')).rejects.toMatchObject(
      { code: 'user_already_exists' }
    );
  });

  it('stores the display name and reports pending email confirmation', async () => {
    auth.signUp.mockResolvedValue(
      respond({ data: { user: { id: 'user-1' }, session: null }, error: null })
    );

    await expect(authRepository.signUpWithEmail('a@b.co', 'secret1', 'Hako')).resolves.toEqual({
      needsEmailConfirmation: true,
    });
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'a@b.co',
      password: 'secret1',
      options: { data: { display_name: 'Hako' } },
    });
  });
});

describe('authRepository provider flows', () => {
  it('reports a cancelled provider sheet without calling Supabase', async () => {
    mockedRequestGoogle.mockResolvedValue(null);

    await expect(authRepository.signInWithGoogle()).rejects.toMatchObject({ code: 'cancelled' });
    expect(auth.signInWithIdToken).not.toHaveBeenCalled();
  });

  it('wraps native provider failures as provider_unavailable', async () => {
    mockedRequestGoogle.mockRejectedValue(new Error('DEVELOPER_ERROR'));

    await expect(authRepository.signInWithGoogle()).rejects.toMatchObject({
      code: 'provider_unavailable',
    });
  });

  it('exchanges the provider ID token for a Supabase session', async () => {
    mockedRequestGoogle.mockResolvedValue({ token: 'google-id-token' });
    auth.signInWithIdToken.mockResolvedValue(respond({ data: {}, error: null }));

    await expect(authRepository.signInWithGoogle()).resolves.toBeUndefined();
    expect(auth.signInWithIdToken).toHaveBeenCalledWith({
      provider: 'google',
      token: 'google-id-token',
    });
  });

  it('passes the raw Apple nonce along, so Supabase can check the token was minted for it', async () => {
    mockedRequestApple.mockResolvedValue({ token: 'apple-id-token', nonce: 'raw-nonce' });
    auth.signInWithIdToken.mockResolvedValue(respond({ data: {}, error: null }));

    await expect(authRepository.signInWithApple()).resolves.toBeUndefined();
    expect(auth.signInWithIdToken).toHaveBeenCalledWith({
      provider: 'apple',
      token: 'apple-id-token',
      nonce: 'raw-nonce',
    });
  });
});

describe('authRepository guests', () => {
  it('says so when the server does not let guests in', async () => {
    auth.signInAnonymously.mockResolvedValue(
      respond({
        data: {},
        error: new AuthApiError('disabled', 422, 'anonymous_provider_disabled'),
      })
    );
    await expect(authRepository.signInAsGuest()).rejects.toMatchObject({
      code: 'guest_unavailable',
    });
  });

  // One request is one transaction on the server. As two, a password refused at the second
  // would leave an account with an address and no way in.
  it('upgrades in a single request, on the same user', async () => {
    auth.updateUser.mockResolvedValue(
      respond({ data: { user: { id: 'g', is_anonymous: false } }, error: null })
    );
    auth.refreshSession.mockResolvedValue(respond({ data: {}, error: null }));

    await expect(authRepository.upgradeGuestWithEmail('a@b.co', 'secret1', 'Ada')).resolves.toEqual(
      { needsEmailConfirmation: false }
    );
    expect(auth.updateUser).toHaveBeenCalledTimes(1);
    expect(auth.updateUser).toHaveBeenCalledWith({
      email: 'a@b.co',
      password: 'secret1',
      data: { display_name: 'Ada' },
    });
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('is still a success when only the token refresh fails', async () => {
    auth.updateUser.mockResolvedValue(
      respond({ data: { user: { id: 'g', is_anonymous: false } }, error: null })
    );
    auth.refreshSession.mockRejectedValue(new Error('offline'));
    await expect(authRepository.upgradeGuestWithEmail('a@b.co', 'secret1', 'Ada')).resolves.toEqual(
      { needsEmailConfirmation: false }
    );
  });

  it('reports a pending confirmation while the user is still a guest', async () => {
    auth.updateUser.mockResolvedValue(
      respond({ data: { user: { id: 'g', is_anonymous: true } }, error: null })
    );
    await expect(authRepository.upgradeGuestWithEmail('a@b.co', 'secret1', 'Ada')).resolves.toEqual(
      { needsEmailConfirmation: true }
    );
  });

  it('links Google to the guest instead of switching to another user', async () => {
    mockedRequestGoogle.mockResolvedValue({ token: 'id-token' } as never);
    auth.linkIdentity.mockResolvedValue(
      respond({ data: {}, error: new AuthApiError('taken', 422, 'identity_already_exists') })
    );
    await expect(authRepository.linkGoogle()).rejects.toMatchObject({
      code: 'user_already_exists',
    });
    expect(auth.linkIdentity).toHaveBeenCalledWith({ provider: 'google', token: 'id-token' });
    expect(auth.signInWithIdToken).not.toHaveBeenCalled();
  });
});

describe('authRepository password reset', () => {
  const recoveryAuth = {
    verifyOtp: jest.fn(),
    updateUser: jest.fn(),
    signOut: jest.fn(),
  };
  const ok = { data: {}, error: null };

  beforeEach(() => {
    jest.mocked(createRecoveryClient).mockReturnValue(respond({ auth: recoveryAuth }));
    recoveryAuth.verifyOtp.mockResolvedValue(ok);
    recoveryAuth.updateUser.mockResolvedValue(ok);
    recoveryAuth.signOut.mockResolvedValue({ error: null });
    auth.signInWithPassword.mockResolvedValue(respond(ok));
  });

  it('asks for the code to be sent', async () => {
    auth.resetPasswordForEmail.mockResolvedValue(respond(ok));

    await authRepository.requestPasswordReset('ask@b.co');
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('ask@b.co');
  });

  it('saves the password, ends every old session, and only then signs in', async () => {
    await authRepository.resetPassword('order@b.co', '123456', 'new-secret');

    expect(recoveryAuth.verifyOtp).toHaveBeenCalledWith({
      email: 'order@b.co',
      token: '123456',
      type: 'recovery',
    });
    expect(recoveryAuth.updateUser).toHaveBeenCalledWith({ password: 'new-secret' });
    expect(recoveryAuth.signOut).toHaveBeenCalledWith({ scope: 'global' });
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'order@b.co',
      password: 'new-secret',
    });
    const [savedAt, endedAt, signedInAt] = [
      recoveryAuth.updateUser,
      recoveryAuth.signOut,
      auth.signInWithPassword,
    ].map((step) => step.mock.invocationCallOrder[0] ?? 0);
    expect(savedAt).toBeLessThan(endedAt ?? 0);
    expect(endedAt).toBeLessThan(signedInAt ?? 0);
  });

  it('does not touch the password when the code is wrong', async () => {
    recoveryAuth.verifyOtp.mockResolvedValue({
      data: {},
      error: new AuthApiError('Token has expired or is invalid', 403, 'otp_expired'),
    });

    await expect(
      authRepository.resetPassword('wrong@b.co', '000000', 'new-secret')
    ).rejects.toMatchObject({ code: 'invalid_code' });
    expect(recoveryAuth.updateUser).not.toHaveBeenCalled();
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('lets a turned down password be corrected without spending a second code', async () => {
    recoveryAuth.updateUser.mockResolvedValueOnce({
      data: {},
      error: new AuthApiError('Password is too weak', 422, 'weak_password'),
    });

    await expect(
      authRepository.resetPassword('weak@b.co', '123456', '123456')
    ).rejects.toMatchObject({ code: 'weak_password' });
    await authRepository.resetPassword('weak@b.co', '123456', 'better-secret');

    expect(recoveryAuth.verifyOtp).toHaveBeenCalledTimes(1);
    expect(auth.signInWithPassword).toHaveBeenCalledTimes(1);
  });

  it('accepts the password they already had', async () => {
    recoveryAuth.updateUser.mockResolvedValue({
      data: {},
      error: new AuthApiError('Same password', 422, 'same_password'),
    });

    await expect(
      authRepository.resetPassword('same@b.co', '123456', 'old-secret')
    ).resolves.toBeUndefined();
  });

  it('only signs in on the next try when the connection dropped after saving', async () => {
    auth.signInWithPassword.mockResolvedValueOnce(
      respond({ data: {}, error: new AuthRetryableFetchError('Failed to fetch', 0) })
    );

    await expect(
      authRepository.resetPassword('drop@b.co', '123456', 'new-secret')
    ).rejects.toMatchObject({ code: 'network' });
    await authRepository.resetPassword('drop@b.co', '123456', 'new-secret');

    expect(recoveryAuth.verifyOtp).toHaveBeenCalledTimes(1);
    expect(recoveryAuth.updateUser).toHaveBeenCalledTimes(1);
    expect(auth.signInWithPassword).toHaveBeenCalledTimes(2);
  });
});
