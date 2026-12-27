import { isAxiosError } from 'axios';
import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js';
import i18n from '../i18n/config';
import { getDeviceId } from '../deviceId';
import { newRequestId, tracedAxios } from '../requestTracing';
import { getSupabase } from '../../data/supabase/client';
import { FallbackReason, looksLikeCrisis } from '../../safety';
import { loadAiConsent } from '../storage/aiConsentStore';
import { getOfflineFallbackSteps } from '../offlineFallback';
import { normalizeSteps, type BreakdownStep, type StepDifficulty } from '../breakdownSteps';

/**
 * Where a successful breakdown came from. The last two never reached the server: `offline` could
 * not, and `withheld` was kept on the phone because the person has not allowed AI.
 */
export type BreakdownSource = 'model' | 'repaired' | 'fallback' | 'offline' | 'withheld';

/**
 * Response from the break-task edge function. The breakdown follows the server's versioned
 * output contract; `meta.prompt_version` says which one.
 */
export interface BreakTaskResponse {
  success: boolean;
  breakdown?: {
    language: 'tr' | 'en';
    empathy_bridge: string; // Acknowledgement of how hard the task feels
    first_step_hook: string; // Laughably easy action that breaks the paralysis
    steps: {
      id: string;
      title: string;
      instruction: string;
      estimated_minutes: number;
      difficulty: StepDifficulty;
    }[];
    stopping_point: string; // Explicit permission to stop after the last step
  };
  /** Answers a request with `stuck`. Untrusted until it has been through `normalizeSteps`. */
  unstuck?: { note?: unknown; steps?: unknown };
  meta?: {
    prompt_version: string;
    source: Exclude<BreakdownSource, 'offline' | 'withheld'>;
    /** The id the server stored this request's telemetry under. Feedback must use this one. */
    request_id?: string;
  };
  fallback_reason?: string;
  /** With CONTENT_FLAGGED: whether the content suggests self-harm. Absent from older servers. */
  crisis?: boolean;
  /** With RATE_DOWN: which limit was reached. Absent from older servers. */
  limit?: { scope?: string; retry_after_seconds?: number; is_guest?: boolean };
  error?: string;
  token_usage?: number;
  latency_ms?: number;
}

export interface BreakTaskRequest {
  input: string;
  /** The client's tracing id, so server logs can be matched with client logs. */
  request_id?: string;
  /** The language the app is running in; the server uses it only when the task is ambiguous. */
  language?: 'tr' | 'en';
  /** Set when the person stopped at one step of a plan and wants that step made easier. */
  stuck?: { title: string; instruction: string; reason: StuckReason };
}

/** Why someone stopped at a step. It decides what kind of help the step needs. */
export const STUCK_REASONS = ['too_big', 'unclear', 'dread', 'blocked'] as const;
export type StuckReason = (typeof STUCK_REASONS)[number];

/** This person's own plan limit, as opposed to one they share with others. */
export type PlanLimit = { retryAfterSeconds: number; isGuest: boolean };

export type BreakTaskResult =
  | {
      success: true;
      empathyBridge?: string;
      firstStepHook?: string;
      stoppingPoint?: string;
      steps: BreakdownStep[];
      /** Id of the analytics row this breakdown was logged under, for later feedback. */
      requestId?: string;
      source: BreakdownSource;
      promptVersion?: string;
      tokenUsage?: number;
      latencyMs?: number;
    }
  | {
      success: false;
      fallbackReason: FallbackReason;
      error?: string;
      /** Set with CONTENT_FLAGGED only. */
      crisis?: boolean;
      /** Set with RATE_DOWN, when the server said which limit it was. */
      limit?: PlanLimit;
    };

// Hard ceiling on perceived latency. It covers generation plus one repair round-trip, and the
// server budgets itself to answer inside it; past this point offline steps beat waiting.
const REQUEST_TIMEOUT_MS = 20_000;
// Offline, Auth tries for much longer than that to renew a session.
const RENEWAL_TIMEOUT_MS = 6_000;

const KNOWN_REASONS = new Set<string>(Object.values(FallbackReason));

// The reason code comes from the network, so it is checked rather than cast.
function reasonFrom(value: unknown, otherwise: FallbackReason): FallbackReason {
  return typeof value === 'string' && KNOWN_REASONS.has(value)
    ? (value as FallbackReason)
    : otherwise;
}

type BreakTaskFailure = Extract<BreakTaskResult, { success: false }>;

/** Steps made on the phone. No moderation has seen the text, so the phone looks for a crisis. */
function offlineResult(task: string, source: 'offline' | 'withheld' = 'offline'): BreakTaskResult {
  if (looksLikeCrisis(task)) {
    return { ...failure(FallbackReason.CONTENT_FLAGGED, 'Crisis content'), crisis: true };
  }
  return { success: true, steps: getOfflineFallbackSteps(task), source };
}

function failure(fallbackReason: FallbackReason, error: string): BreakTaskFailure {
  return { success: false, fallbackReason, error };
}

// Without a tracing id the breakdown still works; only log correlation is lost.
function safeRequestId(): string | undefined {
  try {
    return newRequestId();
  } catch (error) {
    console.warn('Failed to generate a request id:', error);
    return undefined;
  }
}

/**
 * The language the app is running in, for the server to fall back on.
 *
 * The server can only guess at the language of a short task, and it used to guess English
 * whenever it could not tell — so a Turkish task with no Turkish letters in it came back in
 * English. The app has never had to guess: this is the language its own interface is in.
 */
function appLanguage(): 'tr' | 'en' | undefined {
  const current = i18n.language?.split('-')[0];
  return current === 'tr' || current === 'en' ? current : undefined;
}

/**
 * What a 429 means for the person holding the phone.
 *
 * Their own limit is theirs to know about: it comes with when it opens again. A crowded network
 * or a system at its ceiling is nothing they did and nothing they can act on, so they get offline
 * steps, like for any other server trouble.
 */
function rateLimited(task: string, body: BreakTaskResponse | undefined): BreakTaskResult {
  const limit = body?.limit;
  if (limit?.scope === 'network' || limit?.scope === 'system') return offlineResult(task);

  const result = failure(FallbackReason.RATE_DOWN, 'Too many requests');
  const wait = limit?.retry_after_seconds;
  return typeof wait === 'number' && Number.isFinite(wait) && wait > 0
    ? { ...result, limit: { retryAfterSeconds: wait, isGuest: limit?.is_guest === true } }
    : result;
}

export function edgeFunctionUrl(): string | undefined {
  return (
    process.env.EXPO_PUBLIC_SUPABASE_EDGE_FUNCTION_URL ||
    process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$|$/, '/functions/v1/break-task')
  );
}

/** Null when nobody is signed in. Throws when the session is too old to use and cannot be renewed. */
async function currentSession(): Promise<Session | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Session renewal timed out')), RENEWAL_TIMEOUT_MS);
  });
  try {
    const { data, error } = await Promise.race([getSupabase().auth.getSession(), tooLong]);
    if (!data.session && isAuthRetryableFetchError(error)) throw error;
    return data.session;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Posts to the edge function as the signed-in person. Null when nobody is signed in; throws what
 * axios throws. Whether the text may be sent at all is the caller's to check, before this.
 */
export async function postBreakTask(
  url: string,
  body: Pick<BreakTaskRequest, 'input' | 'stuck'>,
  timeout = REQUEST_TIMEOUT_MS
): Promise<BreakTaskResponse | null> {
  const clientRequestId = safeRequestId();
  const session = await currentSession();
  if (!session) return null;

  // Identity comes from the JWT alone; the gateway passes a request through without `apikey`
  // (checked against the deployed functions). The anon key rides along because it is public
  // anyway and some Supabase deployments do still read it.
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const payload: BreakTaskRequest = {
    ...body,
    request_id: clientRequestId,
    language: appLanguage(),
  };
  const deviceId = await getDeviceId();
  const response = await tracedAxios.post<BreakTaskResponse>(url, payload, {
    timeout,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      ...(anonKey ? { apikey: anonKey } : {}),
      ...(clientRequestId ? { 'x-request-id': clientRequestId } : {}),
      ...(deviceId ? { 'x-device-id': deviceId } : {}),
    },
  });
  return response.data;
}

/**
 * Breaks a task into steps through the break-task edge function.
 *
 * Never throws. Problems the user can act on (their own limit, an expired session, a rejected
 * input, flagged content) come back as a failure with a reason. Everything else (no network,
 * a timeout, a server error, no backend configured) comes back as offline steps, because for
 * someone struggling to start, generic steps now beat an error message.
 *
 * A task leaves the phone here and in `unstickStep`, so both stop at a missing permission.
 */
export async function breakTask(input: string): Promise<BreakTaskResult> {
  const task = input.trim();
  const url = edgeFunctionUrl();
  if (!url) {
    return offlineResult(task);
  }
  if ((await loadAiConsent()) !== 'granted') {
    return offlineResult(task, 'withheld');
  }

  try {
    const data = await postBreakTask(url, { input: task });
    if (!data) {
      return failure(FallbackReason.AUTH_EXPIRED, 'Not signed in');
    }
    // The response is still untrusted input: only well-formed steps make it into the app.
    const steps = normalizeSteps(data.breakdown?.steps);

    if (data.success && steps.length > 0) {
      return {
        success: true,
        empathyBridge: data.breakdown?.empathy_bridge,
        firstStepHook: data.breakdown?.first_step_hook,
        stoppingPoint: data.breakdown?.stopping_point,
        steps,
        requestId: data.meta?.request_id,
        source: data.meta?.source ?? 'model',
        promptVersion: data.meta?.prompt_version,
        tokenUsage: data.token_usage,
        latencyMs: data.latency_ms,
      };
    }

    // CONTENT_FLAGGED carries no copy: the screens render their own localized content. It does
    // carry whether this is a crisis, which decides which screen that is.
    const reason = reasonFrom(data.fallback_reason, FallbackReason.VALIDATION);
    if (reason === FallbackReason.CONTENT_FLAGGED) {
      return {
        success: false,
        fallbackReason: reason,
        error: data.error,
        ...(typeof data.crisis === 'boolean' ? { crisis: data.crisis } : {}),
      };
    }
    return failure(reason, data.error || 'Unknown error occurred');
  } catch (error) {
    console.warn('breakTask API call failed:', error);
    const status = isAxiosError(error) ? error.response?.status : undefined;

    if (status === 429) {
      return rateLimited(
        task,
        isAxiosError<BreakTaskResponse>(error) ? error.response?.data : undefined
      );
    }
    if (status === 401) {
      return failure(FallbackReason.AUTH_EXPIRED, 'Session expired');
    }
    if (status !== undefined && status >= 400 && status < 500) {
      return failure(FallbackReason.VALIDATION, 'Request rejected');
    }
    return offlineResult(task);
  }
}
