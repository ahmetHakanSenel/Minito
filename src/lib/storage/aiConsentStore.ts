import { accountKey } from './accountStore';
import { readJson, writeJson } from './jsonStore';

/**
 * Whether this account lets its text go to the AI provider. Asked before the first plan, and
 * changeable on the privacy screen. The app stores ask for exactly this: say who gets the text,
 * and get a yes first.
 *
 * Kept per account and on the phone, so the answer of one person never speaks for the next one to
 * sign in here.
 */
export type AiConsent = 'granted' | 'declined';

const FILE = 'ai-consent';

/** Null until the person has answered. Anything unreadable counts as not answered. */
export async function loadAiConsent(): Promise<AiConsent | null> {
  const key = accountKey(FILE);
  if (!key) return null;
  const stored = await readJson<{ answer?: unknown }>(key);
  return stored?.answer === 'granted' || stored?.answer === 'declined' ? stored.answer : null;
}

/** False when it could not be written, in which case the earlier answer still stands. */
export async function saveAiConsent(answer: AiConsent): Promise<boolean> {
  const key = accountKey(FILE);
  return key !== null && (await writeJson(key, { answer, answeredAt: Date.now() }));
}
