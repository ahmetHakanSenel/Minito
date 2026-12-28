import { isAuthError, isAuthRetryableFetchError, type Session } from '@supabase/supabase-js';
import {
  BackendUnavailableError,
  createRecoveryClient,
  getSupabase,
  isBackendConfigured,
  savedSession,
} from '../data/supabase/client';
import { isGuestSignInEnabled } from '../data/auth/guestAuth';
import { isAppleSignInAvailable, requestAppleCredential } from '../data/auth/appleAuth';
import { isGoogleSignInAvailable, requestGoogleCredential } from '../data/auth/googleAuth';
import type { IdTokenCredential } from '../data/auth/idTokenCredential';

export type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'user_already_exists'
  | 'weak_password'
  | 'invalid_email'
  | 'invalid_code'
  | 'rate_limited'
  | 'network'
  | 'backend_unavailable'
  | 'provider_unavailable'
  | 'guest_unavailable'
  | 'cancelled'
  | 'unknown';

export class AuthRepositoryError extends Error {
  constructor(
    readonly code: AuthErrorCode,
    readonly original?: unknown
  ) {
    super(`Authentication failed: ${code}`);
    this.name = 'AuthRepositoryError';
  }
}

export type SignUpResult = {
  needsEmailConfirmation: boolean;
};

export const DISPLAY_NAME_MAX_LENGTH = 30;

function mapSupabaseCode(code: string | undefined): AuthErrorCode {
  switch (code) {
    case 'invalid_credentials':
      return 'invalid_credentials';
    case 'email_not_confirmed':
      return 'email_not_confirmed';
    case 'user_already_exists':
    case 'email_exists':
    case 'identity_already_exists':
      return 'user_already_exists';
    case 'weak_password':
      return 'weak_password';
    case 'email_address_invalid':
      return 'invalid_email';
    // Auth answers a mistyped code and an expired one with the same error.
    case 'otp_expired':
      return 'invalid_code';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'rate_limited';
    case 'anonymous_provider_disabled':
      return 'guest_unavailable';
    case 'manual_linking_disabled':
      return 'provider_unavailable';
    default:
      return 'unknown';
  }
}

function toRepositoryError(error: unknown): AuthRepositoryError {
  if (error instanceof AuthRepositoryError) {
    return error;
  }
  if (error instanceof BackendUnavailableError) {
    return new AuthRepositoryError('backend_unavailable', error);
  }
  if (isAuthRetryableFetchError(error)) {
    return new AuthRepositoryError('network', error);
  }
  if (isAuthError(error)) {
    return new AuthRepositoryError(mapSupabaseCode(error.code), error);
  }
  return new AuthRepositoryError('unknown', error);
}

// Resolving the client per call turns a missing backend into a typed, recoverable error.
function auth() {
  try {
    return getSupabase().auth;
  } catch (error) {
    throw toRepositoryError(error);
  }
}

// How long the app waits at launch for an old session to be renewed. Offline, Auth itself goes on
// trying for the better part of a minute.
const RENEWAL_WAIT_MS = 1500;

function onSessionChange(listener: (session: Session | null) => void): () => void {
  if (!isBackendConfigured) {
    // Nothing to restore without a backend; report "signed out" so the app can finish booting.
    listener(null);
    return () => {};
  }
  let isWaiting = true;
  const tell = (session: Session | null) => {
    isWaiting = false;
    clearTimeout(timer);
    listener(session);
  };
  // Being offline is not being signed out: plans and the planner are on the phone. Auth renews the
  // session once it can, and says so if the server refuses.
  const timer = setTimeout(() => {
    const saved = savedSession();
    if (isWaiting && saved) tell(saved);
  }, RENEWAL_WAIT_MS);
  const { data } = auth().onAuthStateChange((event, session) => {
    if (event === 'INITIAL_SESSION' && !session) {
      if (isWaiting) tell(savedSession());
      return;
    }
    tell(session);
  });
  return () => {
    clearTimeout(timer);
    data.subscription.unsubscribe();
  };
}

async function signInWithEmail(email: string, password: string): Promise<void> {
  const { error } = await auth().signInWithPassword({ email, password });
  if (error) {
    throw toRepositoryError(error);
  }
}

async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<SignUpResult> {
  const { data, error } = await auth().signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) {
    throw toRepositoryError(error);
  }
  // With email confirmation enabled, Supabase creates the user but withholds the session.
  return { needsEmailConfirmation: data.session === null };
}

/**
 * Starts without an account. The user is real, with their own rows and their own limits; only
 * the way back in is missing, so leaving the app for good means leaving the data too.
 */
async function signInAsGuest(): Promise<void> {
  const { error } = await auth().signInAnonymously();
  if (error) {
    throw toRepositoryError(error);
  }
}

/**
 * Turns the guest into an account holder. It stays the same user, so every plan and project is
 * already where it should be. Never `signUp`: that would create a second user and leave
 * everything behind with the first.
 *
 * Address, password and name go in one request, which Auth applies as one transaction. Sent one
 * after the other, a password turned down at the second step would leave an account that nobody
 * could ever sign in to again.
 */
async function upgradeGuestWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<SignUpResult> {
  const supabaseAuth = auth();
  const { data, error } = await supabaseAuth.updateUser({
    email,
    password,
    data: { display_name: displayName },
  });
  if (error) {
    throw toRepositoryError(error);
  }
  // With email confirmation enabled they stay a guest until the link is opened.
  if (data.user.is_anonymous) {
    return { needsEmailConfirmation: true };
  }
  // The token still says "guest" until it is replaced. It would be within the hour anyway, so
  // failing to do it now is no reason to report the upgrade as failed.
  await supabaseAuth.refreshSession().catch(() => {});
  return { needsEmailConfirmation: false };
}

async function signInWithProvider(
  provider: 'google' | 'apple',
  requestCredential: () => Promise<IdTokenCredential | null>,
  /** `link` attaches the identity to the guest who is signed in, instead of switching user. */
  purpose: 'signIn' | 'link' = 'signIn'
): Promise<void> {
  const supabaseAuth = auth();
  let credential: IdTokenCredential | null;
  try {
    credential = await requestCredential();
  } catch (error) {
    throw new AuthRepositoryError('provider_unavailable', error);
  }
  if (credential === null) {
    throw new AuthRepositoryError('cancelled');
  }
  // With a nonce, Supabase checks that the token was issued for this very sign-in attempt.
  const idToken = {
    provider,
    token: credential.token,
    ...(credential.nonce ? { nonce: credential.nonce } : {}),
  };
  const { error } =
    purpose === 'link'
      ? await supabaseAuth.linkIdentity(idToken)
      : await supabaseAuth.signInWithIdToken(idToken);
  if (error) {
    throw toRepositoryError(error);
  }
}

/**
 * E-mails a code for choosing a new password. Auth answers the same way when nobody has this
 * address, and so must the screen: otherwise anyone could find out who uses Minito.
 */
async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await auth().resetPasswordForEmail(email);
  if (error) {
    throw toRepositoryError(error);
  }
}

type Recovery = {
  email: string;
  code: string;
  auth: ReturnType<typeof createRecoveryClient>['auth'];
  isPasswordSaved: boolean;
};

// A code works once. When the step after it fails, a turned down password or a lost connection,
// the next try has to go on from here instead of asking for a code that is already spent.
let recovery: Recovery | null = null;

async function verifyRecoveryCode(email: string, code: string): Promise<Recovery> {
  if (recovery?.email === email && recovery.code === code) {
    return recovery;
  }
  recovery = null;
  const recoveryAuth = createRecoveryClient().auth;
  const { error } = await recoveryAuth.verifyOtp({ email, token: code, type: 'recovery' });
  if (error) {
    throw toRepositoryError(error);
  }
  recovery = { email, code, auth: recoveryAuth, isPasswordSaved: false };
  return recovery;
}

/** Saves the new password with the code from the e-mail, then signs in with it. */
async function resetPassword(email: string, code: string, newPassword: string): Promise<void> {
  try {
    const current = await verifyRecoveryCode(email, code);
    if (!current.isPasswordSaved) {
      const { error } = await current.auth.updateUser({ password: newPassword });
      // Choosing the password they already had is not a mistake: they remember it now.
      if (error && !(isAuthError(error) && error.code === 'same_password')) {
        throw error;
      }
      current.isPasswordSaved = true;
      // Whoever knew the old password must not stay signed in on another phone. If this fails
      // the password is still changed, so it does not hold the person up.
      await current.auth.signOut({ scope: 'global' }).catch(() => {});
    }
  } catch (error) {
    throw toRepositoryError(error);
  }
  await signInWithEmail(email, newPassword);
  recovery = null;
}

async function signOut(): Promise<void> {
  const { error } = await auth().signOut();
  if (error) {
    throw toRepositoryError(error);
  }
}

// Supabase emits USER_UPDATED afterwards, so session listeners pick up the new name.
async function updateDisplayName(displayName: string): Promise<void> {
  const { error } = await auth().updateUser({ data: { display_name: displayName } });
  if (error) {
    throw toRepositoryError(error);
  }
}

export const authRepository = {
  isBackendAvailable: isBackendConfigured,
  onSessionChange,
  signInWithEmail,
  signUpWithEmail,
  signInAsGuest,
  /**
   * Off until the server's recovery e-mail carries the code (docs/RUNBOOK.md). The default
   * template sends a link that has nowhere to open.
   */
  isPasswordResetAvailable: process.env.EXPO_PUBLIC_PASSWORD_RESET_ENABLED === 'true',
  requestPasswordReset,
  resetPassword,
  upgradeGuestWithEmail,
  linkGoogle: (): Promise<void> => signInWithProvider('google', requestGoogleCredential, 'link'),
  linkApple: (): Promise<void> => signInWithProvider('apple', requestAppleCredential, 'link'),
  isGuestSignInAvailable: isGuestSignInEnabled,
  signInWithGoogle: (): Promise<void> => signInWithProvider('google', requestGoogleCredential),
  signInWithApple: (): Promise<void> => signInWithProvider('apple', requestAppleCredential),
  signOut,
  updateDisplayName,
  isGoogleSignInAvailable: (): Promise<boolean> => isGoogleSignInAvailable().catch(() => false),
  isAppleSignInAvailable: (): Promise<boolean> => isAppleSignInAvailable().catch(() => false),
};
