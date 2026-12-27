import { readJson, removeJson, writeJson } from './jsonStore';

/**
 * Device files that belong to an account rather than to the phone.
 *
 * Focus history and the half-finished session used to live in one file each, so whoever signed in
 * next on the same phone saw the previous person's insights and could resume their task. Each
 * account now has its own copy.
 */

export type AccountFile =
  | 'focus-sessions'
  | 'active-session'
  | 'running-session'
  | 'plan-reminder'
  | 'step-timer'
  | 'ai-consent'
  | 'usage-events';

const ACCOUNT_FILES: AccountFile[] = [
  'focus-sessions',
  'active-session',
  'running-session',
  'plan-reminder',
  'step-timer',
  'ai-consent',
  'usage-events',
];

let currentAccount: string | null = null;

/** Called by the auth layer before any screen of that account can render. */
export function setStorageAccount(userId: string | null): void {
  currentAccount = userId;
}

/**
 * The file name for whoever is signed in now, or null when nobody is.
 *
 * Callers take it before they start waiting for anything: work queued by one account must be
 * written to that account's file even if another has signed in by the time it runs.
 */
export function accountKey(file: AccountFile): string | null {
  return currentAccount ? `${file}-${currentAccount}` : null;
}

/**
 * Reads an account's file. The single file from before accounts were separated goes to the first
 * account that asks for it, which on nearly every phone is the only one there is.
 */
export async function readAccountJson<T>(file: AccountFile, key: string): Promise<T | null> {
  const own = await readJson<T>(key);
  if (own !== null) return own;

  const shared = await readJson<T>(file);
  if (shared === null) return null;
  // Removed only once the copy is safely written; otherwise the next read tries again.
  if (await writeJson(key, shared)) await removeJson(file);
  return shared;
}

export async function clearAccountFiles(userId: string): Promise<void> {
  await Promise.all(ACCOUNT_FILES.map((file) => removeJson(`${file}-${userId}`)));
}
