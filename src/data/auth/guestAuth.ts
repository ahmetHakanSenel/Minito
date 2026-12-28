import { isBackendConfigured } from '../supabase/client';

const PROBE_TIMEOUT_MS = 5000;

/**
 * Whether the server lets people start without an account; null when it did not answer.
 *
 * Read from Auth's public settings rather than from a build flag, so that guest sign-in can be
 * switched on, or off in the middle of an attack, without releasing the app. No answer is not a
 * no: whoever opens Minito for the first time on a train is still let in once it connects.
 */
export async function isGuestSignInEnabled(): Promise<boolean | null> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!isBackendConfigured || !url || !anonKey) return false;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: anonKey },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const settings = (await response.json()) as { external?: { anonymous_users?: unknown } };
    return settings.external?.anonymous_users === true;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
