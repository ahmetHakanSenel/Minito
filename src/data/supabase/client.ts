import { createClient, processLock, type Session } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import type { Database } from './database.types';
import { secureSessionStorage } from './secureSessionStorage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isBackendConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export class BackendUnavailableError extends Error {
  constructor() {
    super(
      'Supabase is not configured: EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY is missing.'
    );
    this.name = 'BackendUnavailableError';
  }
}

type MinitoSupabaseClient = ReturnType<typeof createClient<Database>>;

let lastSaved: string | null = null;

/** The encrypted storage, plus a note of the session that was last read from it or written to it. */
const notedSessionStorage: typeof secureSessionStorage = {
  async getItem(key) {
    const value = await secureSessionStorage.getItem(key);
    if (key.endsWith('-auth-token')) lastSaved = value;
    return value;
  },
  async setItem(key, value) {
    await secureSessionStorage.setItem(key, value);
    if (key.endsWith('-auth-token')) lastSaved = value;
  },
  async removeItem(key) {
    if (key.endsWith('-auth-token')) lastSaved = null;
    await secureSessionStorage.removeItem(key);
  },
};

/**
 * The session on the phone, however old. Auth answers "nobody" for one it cannot renew, which is
 * what being offline an hour after the last use looks like.
 */
export function savedSession(): Session | null {
  if (!lastSaved) return null;
  try {
    const session = JSON.parse(lastSaved) as Partial<Session> | null;
    return session?.access_token && session.refresh_token && session.user?.id
      ? (session as Session)
      : null;
  } catch {
    return null;
  }
}

const client: MinitoSupabaseClient | null =
  supabaseUrl && supabaseAnonKey
    ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
        auth: {
          storage: notedSessionStorage,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          // React Native has no Web Locks API, so without this the client runs unlocked and two
          // token refreshes can interleave their storage writes.
          lock: processLock,
        },
      })
    : null;

if (!client && __DEV__) {
  console.warn(
    'Supabase is not configured, so the app runs in offline mode. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.'
  );
}

/**
 * Returns the configured client, or throws BackendUnavailableError so callers can degrade to
 * an offline state instead of crashing at import time.
 */
export function getSupabase(): MinitoSupabaseClient {
  if (!client) {
    throw new BackendUnavailableError();
  }
  return client;
}

/**
 * A client that lives only in memory, for resetting a forgotten password. Proving the e-mailed
 * code creates a session, and on the main client that session would open the app before the new
 * password was saved. Here nobody sees it, and it is gone when the app closes.
 */
export function createRecoveryClient(): MinitoSupabaseClient {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new BackendUnavailableError();
  }
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      storageKey: 'minito-password-recovery',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      lock: processLock,
    },
  });
}

// Refresh timers are unreliable while a mobile app is backgrounded, so tie them to foreground state.
if (client && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      client.auth.startAutoRefresh();
    } else {
      client.auth.stopAutoRefresh();
    }
  });
}
