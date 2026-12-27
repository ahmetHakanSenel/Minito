import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import type { Session, User } from '@supabase/supabase-js';
import { clearStepTimer } from '../../../lib/focus/stepTimer';
import { clearPlanReminder } from '../../../lib/reminders/planReminder';
import { authRepository, type SignUpResult } from '../../../repositories/authRepository';
import { setMonitoringUser } from '../../../lib/monitoring/sentry';
import { accountKey, setStorageAccount } from '../../../lib/storage/accountStore';

type SocialProviders = {
  google: boolean;
  apple: boolean;
  /** The server decides this one, so it can be switched off without a new release. */
  guest: boolean;
};

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  displayName: string | null;
  /** Signed in without an account: nothing can bring this user back once they leave. */
  isGuest: boolean;
  isInitializing: boolean;
  isBackendAvailable: boolean;
  providers: SocialProviders;
  /** False until the ways to sign in were asked for once, or that took too long. */
  areProvidersKnown: boolean;
  /** The server did not answer; it is being asked again. */
  isServerSilent: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<SignUpResult>;
  signInWithGoogle: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  signInAsGuest: () => Promise<void>;
  upgradeGuestWithEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<SignUpResult>;
  linkGoogle: () => Promise<void>;
  linkApple: () => Promise<void>;
  isPasswordResetAvailable: boolean;
  requestPasswordReset: (email: string) => Promise<void>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
};

// How long the sign-in screen waits for the server to say whether guests are let in.
const PROVIDERS_WAIT_MS = 2000;
// How soon a server that did not answer is asked again.
const PROBE_AGAIN_MS = 4000;

const AuthContext = createContext<AuthContextValue | null>(null);

// Social providers fill full_name/name, which serve as a fallback until the user picks a handle.
function readDisplayName(user: User | null): string | null {
  const metadata = user?.user_metadata ?? {};
  const candidate = metadata.display_name ?? metadata.full_name ?? metadata.name;
  return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [providers, setProviders] = useState<SocialProviders>({
    google: false,
    apple: false,
    guest: false,
  });
  const [areProvidersKnown, setAreProvidersKnown] = useState(false);
  const [isServerSilent, setIsServerSilent] = useState(false);

  // Supabase emits INITIAL_SESSION on subscribe, so the first callback marks restoration complete.
  useEffect(
    () =>
      authRepository.onSessionChange((nextSession) => {
        // Before the state update: the screens it renders read their files straight away.
        setStorageAccount(nextSession?.user.id ?? null);
        setSession(nextSession);
        setIsInitializing(false);
        setMonitoringUser(nextSession?.user.id ?? null);
      }),
    []
  );

  // The answers matter on the login and account screens, and one of them needs the network. A
  // phone that was offline at launch would otherwise not offer guest sign-in until a restart, so
  // they are asked for again until the server answers, after a sign-out and whenever the app comes
  // back to the front.
  const needsProviders = session === null || session.user.is_anonymous === true;
  useEffect(() => {
    if (!needsProviders) return undefined;
    let active = true;
    let again: ReturnType<typeof setTimeout> | undefined;
    const probe = () => {
      clearTimeout(again);
      Promise.all([
        authRepository.isGoogleSignInAvailable(),
        authRepository.isAppleSignInAvailable(),
        authRepository.isGuestSignInAvailable(),
      ])
        .then(([google, apple, guest]) => {
          if (!active) return;
          setIsServerSilent(guest === null);
          setProviders((previous) => ({ google, apple, guest: guest ?? previous.guest }));
          if (guest !== null) return;
          // Two probes can overlap when the app comes back to the front; one of them goes on.
          clearTimeout(again);
          again = setTimeout(probe, PROBE_AGAIN_MS);
        })
        // A provider that cannot be probed is simply not offered.
        .catch(() => {})
        .finally(() => {
          if (active) setAreProvidersKnown(true);
        });
    };
    probe();
    const giveUp = setTimeout(() => setAreProvidersKnown(true), PROVIDERS_WAIT_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') probe();
    });
    return () => {
      active = false;
      clearTimeout(giveUp);
      clearTimeout(again);
      subscription.remove();
    };
  }, [needsProviders]);

  const value = useMemo<AuthContextValue>(() => {
    const user = session?.user ?? null;
    return {
      session,
      user,
      displayName: readDisplayName(user),
      isGuest: user?.is_anonymous === true,
      isInitializing,
      isBackendAvailable: authRepository.isBackendAvailable,
      providers,
      areProvidersKnown,
      isServerSilent,
      signInWithEmail: authRepository.signInWithEmail,
      signUpWithEmail: authRepository.signUpWithEmail,
      signInWithGoogle: authRepository.signInWithGoogle,
      signInWithApple: authRepository.signInWithApple,
      signInAsGuest: authRepository.signInAsGuest,
      upgradeGuestWithEmail: authRepository.upgradeGuestWithEmail,
      linkGoogle: authRepository.linkGoogle,
      linkApple: authRepository.linkApple,
      isPasswordResetAvailable: authRepository.isPasswordResetAvailable,
      requestPasswordReset: authRepository.requestPasswordReset,
      resetPassword: authRepository.resetPassword,
      signOut: async () => {
        // Their plan is out of reach once nobody is signed in, but only then: a sign-out that fails
        // must not cost them the reminder. Which files are theirs has to be known before it.
        const reminder = accountKey('plan-reminder');
        const timer = accountKey('step-timer');
        await authRepository.signOut();
        await clearPlanReminder(reminder).catch(() => {});
        await clearStepTimer(timer).catch(() => {});
      },
      updateDisplayName: authRepository.updateDisplayName,
    };
  }, [session, isInitializing, providers, areProvidersKnown, isServerSilent]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
