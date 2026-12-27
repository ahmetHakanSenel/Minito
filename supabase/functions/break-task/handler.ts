import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import {
  bearerToken,
  corsHeaders,
  describeError,
  guardMethod,
  jsonResponse,
  readJsonBody,
} from '../_shared/http.ts';
import type { Moderator } from './moderation.ts';
import {
  type BreakdownSource,
  languageEvidence,
  languageOfPlan,
  PROMPT_VERSION,
  runBreakdownPipeline,
  type TaskBreakdown,
} from './pipeline.ts';
import { createMeter, type ProviderAdapter, REQUEST_BUDGET_MS, withBudget } from './providers.ts';
import {
  bucketsFor,
  deviceIdOf,
  networkOf,
  type QuotaBucket,
  type QuotaDecision,
  type QuotaScope,
  refundable,
  refusedCheckBuckets,
  scopeOf,
} from './quota.ts';
import {
  runUnstickPipeline,
  StuckSchema,
  UNSTICK_PROMPT_VERSION,
  type Unstuck,
} from './unstick.ts';

/**
 * The break-task request handler. Every side effect (auth, quota, moderation, persistence, the
 * model itself) arrives through `BreakTaskDeps`, so the whole request path, ordering rules
 * included, is tested without a network or a database.
 *
 *   method guard → deployment readiness → JWT → body → moderation ∥ quota → pipeline → telemetry
 */

// The body carries one task of at most a thousand characters and a few short fields. Sixteen
// kilobytes is room for the worst case several times over; anything larger is not a task.
export const MAX_BODY_BYTES = 16 * 1024;

const CORS = corsHeaders(['POST'], ['x-request-id', 'x-device-id']);

export const RequestBodySchema = z.object({
  // trim() comes first on purpose: zod runs checks in order, so a whitespace-only task would
  // otherwise pass min(1) and reach the model as an empty string.
  input: z.string().trim().min(1).max(1000),
  // The client's own tracing id, kept for log correlation only. The id that feedback attaches
  // to is issued by the server, so no client can make two rows share one.
  request_id: z.string().uuid().optional(),
  // The language the app is running in. A hint, not an instruction: it decides only what the
  // task text leaves open. Optional, so an older client still works.
  language: z.enum(['tr', 'en']).optional(),
  // Present when the person is inside a plan and has stopped at one step: the reply is then
  // smaller steps for that one instead of a new plan.
  stuck: StuckSchema.optional(),
});

export type FallbackReason =
  'AI_DOWN' | 'MOD_DOWN' | 'RATE_DOWN' | 'VALIDATION' | 'CONTENT_FLAGGED';

export type ResponseBody = {
  success: boolean;
  breakdown?: TaskBreakdown;
  /** Answers `stuck`. Absent when the model could not deliver; the app then uses its own steps. */
  unstuck?: Unstuck;
  meta?: { prompt_version: string; source: BreakdownSource; request_id: string };
  fallback_reason?: FallbackReason;
  /**
   * With CONTENT_FLAGGED: whether the content suggests the person may hurt themselves, which is
   * the only case for crisis support. False means it was refused for another reason. A client
   * that predates the field shows crisis support for every refusal, as all clients once did.
   */
  crisis?: boolean;
  /**
   * With RATE_DOWN: which kind of limit it was and when it opens again. Only `account` and
   * `device` are about this person; the other two mean that others used the budget up.
   */
  limit?: { scope: QuotaScope; retry_after_seconds: number; is_guest: boolean };
  error?: string;
  token_usage?: number;
  latency_ms?: number;
};

/** One row of `tasks`. It never holds the task text: only its HMAC. */
export type TaskRecord = {
  request_id: string;
  user_id: string;
  input_hash: string;
  latency_ms: number;
  token_usage: number | null;
  fallback_reason: 'CONTENT_FLAGGED' | 'AI_DOWN' | null;
  ai_model?: string;
  prompt_version?: string;
  ai_latency_ms?: number;
  breakdown_source?: BreakdownSource;
  prompt_token_usage?: number;
  completion_token_usage?: number;
  cached_token_usage?: number;
  finish_reason?: string | null;
  response_language?: string | null;
  language_match?: boolean | null;
  validation_issues?: string[] | null;
  steps?: TaskBreakdown['steps'];
};

export type AuthenticatedUser = {
  id: string;
  /** Started without an account. A real user with a real JWT, on tighter limits. */
  isGuest: boolean;
};

export type LogLevel = 'info' | 'warn' | 'error';

/** Structured logging. Fields carry ids, counts and durations: never task text or model output. */
export type Logger = (level: LogLevel, event: string, fields: Record<string, unknown>) => void;

export type BreakTaskDeps = {
  /** null: no usable provider is configured. */
  provider: ProviderAdapter | null;
  /** null: moderation is not configured. */
  moderator: Moderator | null;
  /** The deployment's explicit, logged decision to serve requests without moderation. */
  allowUnmoderated: boolean;
  /**
   * Resolves null for anon, expired and malformed tokens alike. Throws when Auth itself cannot
   * answer, which must not be mistaken for "signed out".
   */
  authenticate: (token: string) => Promise<AuthenticatedUser | null>;
  /** Atomic: either every budget has room and each is charged one unit, or none is charged. */
  consumeQuotas: (buckets: QuotaBucket[]) => Promise<QuotaDecision>;
  /** Gives one unit back to each budget. */
  refundQuotas: (identifiers: string[]) => Promise<void>;
  /** Keyed hash (HMAC) used for everything that must be countable but not readable. */
  hash: (value: string) => Promise<string>;
  persistTask: (record: TaskRecord) => Promise<void>;
  /** Keeps work alive after the reply without delaying it. */
  runInBackground: (work: Promise<unknown>) => void;
  clientIp: (req: Request) => string | null;
  log: Logger;
  now?: () => number;
  newRequestId?: () => string;
};

// The header is caller-controlled and only ever logged, so it is kept opaque and short.
const SAFE_CLIENT_ID = /^[A-Za-z0-9._:-]{1,64}$/;

function clientRequestIdOf(req: Request, bodyId: string | undefined): string | null {
  if (bodyId) return bodyId;
  const header = req.headers.get('x-request-id');
  return header && SAFE_CLIENT_ID.test(header) ? header : null;
}

/**
 * Charges every budget the request has to fit, or none of them.
 *
 * All or nothing matters in both directions. A person turned away by a crowded network keeps
 * their own allowance for later, and an account that has used up its own cannot drain a budget it
 * shares with others by sending requests that were never going to be served.
 *
 * A check that errors is skipped (fail open) and logged, because a database hiccup should not
 * lock every user out of a budget guard.
 */
async function chargeQuotas(
  deps: BreakTaskDeps,
  buckets: QuotaBucket[],
  context: Record<string, unknown>
): Promise<QuotaDecision & { charged: boolean }> {
  let decision: QuotaDecision;
  try {
    decision = await deps.consumeQuotas(buckets);
  } catch (error) {
    deps.log('error', 'break_task.quota_check_failed', {
      ...context,
      error: describeError(error),
    });
    return { granted: true, charged: false };
  }
  if (!decision.granted) {
    // The name of the limit only: the rest of the identifier is a user id or a hash.
    const limit = decision.blockedBy.split(':')[0];
    const scope = scopeOf(decision.blockedBy);
    // Everyone is locked out when the system ceiling is reached, so that one is not routine.
    deps.log(scope === 'system' ? 'error' : 'warn', 'break_task.rate_limited', {
      ...context,
      scope,
      limit,
      retry_after_seconds: decision.retryAfterSeconds,
    });
  }
  return { ...decision, charged: decision.granted };
}

/** Best effort: a refund that fails costs someone one plan, which is what it was before. */
async function refundPerson(
  deps: BreakTaskDeps,
  buckets: QuotaBucket[],
  context: Record<string, unknown>
): Promise<void> {
  try {
    await deps.refundQuotas(refundable(buckets));
  } catch (error) {
    deps.log('warn', 'break_task.quota_refund_failed', {
      ...context,
      error: describeError(error),
    });
  }
}

export function createBreakTaskHandler(deps: BreakTaskDeps): (req: Request) => Promise<Response> {
  const now = deps.now ?? Date.now;
  const newRequestId = deps.newRequestId ?? (() => crypto.randomUUID());

  return async (req) => {
    const rejected = guardMethod(req, ['POST'], CORS);
    if (rejected) return rejected;

    const startTime = now();
    const requestId = newRequestId();
    const headers = { ...CORS, 'x-request-id': requestId };
    const reply = (body: ResponseBody, status: number) => jsonResponse(body, status, headers);

    try {
      // Deployment problems are answered before authentication, so the client's anonymous
      // health probe reports a misconfigured function as down instead of as a healthy 401.
      if (!deps.provider) {
        deps.log('error', 'break_task.provider_unconfigured', { request_id: requestId });
        return reply(
          { success: false, fallback_reason: 'AI_DOWN', error: 'AI service is not configured' },
          503
        );
      }
      if (!deps.moderator && !deps.allowUnmoderated) {
        deps.log('error', 'break_task.moderation_unconfigured', { request_id: requestId });
        return reply(
          {
            success: false,
            fallback_reason: 'MOD_DOWN',
            error: 'Content moderation is not configured',
          },
          503
        );
      }

      const token = bearerToken(req);
      let user: AuthenticatedUser | null;
      try {
        user = token ? await deps.authenticate(token) : null;
      } catch (error) {
        // A 401 here would make every client drop its session during an Auth outage.
        deps.log('error', 'break_task.auth_unavailable', {
          request_id: requestId,
          error: describeError(error),
        });
        return reply({ success: false, error: 'Authentication is temporarily unavailable' }, 503);
      }
      if (!user) {
        return reply({ success: false, error: 'Unauthorized' }, 401);
      }

      // Read only after authentication, so no one without an account can make it buffer anything.
      const body = await readJsonBody(req, MAX_BODY_BYTES);
      if (!body.ok) {
        deps.log('warn', 'break_task.body_too_large', { request_id: requestId });
        return reply(
          { success: false, fallback_reason: 'VALIDATION', error: 'Request body too large' },
          413
        );
      }
      const parsed = RequestBodySchema.safeParse(body.value);
      if (!parsed.success) {
        return reply(
          {
            success: false,
            fallback_reason: 'VALIDATION',
            error: `Validation error: ${parsed.error.issues
              .map((issue) => `${issue.path.join('.') || '(body)'}: ${issue.message}`)
              .join(', ')}`,
          },
          400
        );
      }

      const { stuck } = parsed.data;
      const context = {
        request_id: requestId,
        client_request_id: clientRequestIdOf(req, parsed.data.request_id),
        ...(stuck ? { stuck_reason: stuck.reason } : {}),
      };
      const task = parsed.data.input.replace(/\s+/g, ' ');
      const moderatedText = stuck ? `${task}\n${stuck.title}\n${stuck.instruction}` : task;
      const appLanguage = parsed.data.language ?? null;
      const ip = deps.clientIp(req);
      const deviceId = deviceIdOf(req.headers);
      // The prefixes keep the hashes of different kinds of value from ever colliding.
      const [inputHash, networkHash, deviceHash] = await Promise.all([
        deps.hash(task),
        ip ? deps.hash(`ip:${networkOf(ip)}`) : Promise.resolve(null),
        deviceId ? deps.hash(`device:${deviceId}`) : Promise.resolve(null),
      ]);
      const recordBase = { request_id: requestId, user_id: user.id, input_hash: inputHash };

      const subject = { userId: user.id, isGuest: user.isGuest, deviceHash, networkHash };
      const buckets = bucketsFor(subject, stuck ? 'unstick' : 'plan');

      // One after the other, although it costs a database round trip: run together, a refused
      // account could call the moderation service without limit. A request that will be served is
      // always checked; a refused one is checked while its own small budget lasts. The client
      // renders crisis content in the user's own locale from the reason code alone: never ship
      // crisis copy from here.
      const quota = await chargeQuotas(deps, buckets, context);
      const mayCheck =
        quota.granted || (await chargeQuotas(deps, refusedCheckBuckets(subject), context)).granted;
      const moderation = deps.moderator && mayCheck ? await deps.moderator(moderatedText) : null;

      if (moderation && !moderation.checked) {
        deps.log('warn', 'break_task.moderation_skipped', {
          ...context,
          reason: moderation.reason,
        });
      }

      // Safety wins over quota: telling someone in crisis that they are out of requests is the
      // wrong answer, whichever gate tripped.
      if (moderation?.flagged) {
        // Crisis support only for self-harm. Unknown categories count as a crisis: wrongly
        // offering support to someone is a far smaller harm than withholding it.
        const crisis = moderation.selfHarm !== false;
        deps.log('info', 'break_task.content_flagged', { ...context, crisis });
        // No plan, no charge.
        if (quota.charged) deps.runInBackground(refundPerson(deps, buckets, context));
        deps.runInBackground(
          deps.persistTask({
            ...recordBase,
            token_usage: null,
            latency_ms: now() - startTime,
            fallback_reason: 'CONTENT_FLAGGED',
          })
        );
        // Both kinds are recorded as CONTENT_FLAGGED: each is a correct refusal, and the SLIs
        // already treat that reason as neither a success nor a failure.
        return reply({ success: false, fallback_reason: 'CONTENT_FLAGGED', crisis }, 200);
      }

      if (!quota.granted) {
        return jsonResponse(
          {
            success: false,
            fallback_reason: 'RATE_DOWN',
            limit: {
              scope: scopeOf(quota.blockedBy),
              retry_after_seconds: quota.retryAfterSeconds,
              is_guest: user.isGuest,
            },
            error: 'Too many requests. Please try again later.',
          } satisfies ResponseBody,
          429,
          { ...headers, 'Retry-After': String(quota.retryAfterSeconds) }
        );
      }

      const provider = deps.provider;
      const meter = createMeter();
      const complete = withBudget(provider, startTime + REQUEST_BUDGET_MS, meter);
      const unstick = stuck
        ? await runUnstickPipeline(complete, { task, stuck, language: appLanguage })
        : null;
      const plan = stuck
        ? null
        : await runBreakdownPipeline(complete, { task, language: appLanguage });
      const result = unstick ?? plan;
      const promptVersion = stuck ? UNSTICK_PROMPT_VERSION : PROMPT_VERSION;

      // ai_latency_ms is model time only; latency_ms stays end-to-end, and the gap is our overhead.
      const telemetry = {
        ai_model: provider.model,
        prompt_version: promptVersion,
        ai_latency_ms: meter.aiLatencyMs,
      };

      if (!result) {
        const latencyMs = now() - startTime;
        deps.log('warn', 'break_task.ai_down', {
          ...context,
          ai_model: provider.model,
          ai_latency_ms: meter.aiLatencyMs,
          latency_ms: latencyMs,
        });
        if (quota.charged) deps.runInBackground(refundPerson(deps, buckets, context));
        deps.runInBackground(
          deps.persistTask({
            ...recordBase,
            ...telemetry,
            token_usage: null,
            latency_ms: latencyMs,
            fallback_reason: 'AI_DOWN',
          })
        );
        return reply(
          {
            success: false,
            fallback_reason: 'AI_DOWN',
            error: 'AI service is temporarily unavailable. Please try again later.',
          },
          503
        );
      }

      const { source, tokens, finishReason, issues } = result;
      const answer = unstick?.value ?? plan?.breakdown ?? null;
      const latencyMs = now() - startTime;
      // A fallback plan's language comes from our own heuristic, so comparing it with that same
      // heuristic would always agree. Only the model's own choice is worth scoring, and only
      // against something we can hold it to: the evidence in the task, or the language we told
      // it to use. A one-word task from a client that sent no preference is not scored at all.
      //
      // The language is read from what the model wrote, not from the label it put on it. The
      // label is the model's own claim, and a metric that trusts it measures whether the model
      // says the right thing about its answer rather than whether the answer is right. The label
      // is used only when the text itself gives no evidence either way.
      const responseLanguage =
        source === 'fallback' || !answer ? null : (languageOfPlan(answer) ?? answer.language);
      const expectedLanguage = languageEvidence(task) ?? appLanguage;
      const languageMatch =
        responseLanguage === null || expectedLanguage === null
          ? null
          : responseLanguage === expectedLanguage;

      deps.log(source === 'model' ? 'info' : 'warn', 'break_task.completed', {
        ...context,
        ai_model: provider.model,
        source,
        token_usage: tokens.total,
        prompt_tokens: tokens.prompt,
        completion_tokens: tokens.completion,
        cached_tokens: tokens.cached,
        finish_reason: finishReason,
        response_language: responseLanguage,
        language_match: languageMatch,
        ai_latency_ms: meter.aiLatencyMs,
        latency_ms: latencyMs,
        ...(issues.length > 0 ? { validation_issues: issues } : {}),
      });

      // Persistence stays off the reply path: its retries once pushed finished plans past the
      // client's 20 s ceiling, and the user saw offline steps for a breakdown already paid for.
      deps.runInBackground(
        deps.persistTask({
          ...recordBase,
          ...telemetry,
          token_usage: tokens.total,
          prompt_token_usage: tokens.prompt,
          completion_token_usage: tokens.completion,
          cached_token_usage: tokens.cached,
          finish_reason: finishReason ?? null,
          response_language: responseLanguage,
          language_match: languageMatch,
          // Which rule the first reply broke, so a prompt is fixed by evidence rather than guess.
          validation_issues: issues.length > 0 ? issues : null,
          latency_ms: latencyMs,
          breakdown_source: source,
          fallback_reason: null,
          steps: answer?.steps,
        })
      );

      return reply(
        {
          success: true,
          ...(plan ? { breakdown: plan.breakdown } : {}),
          ...(unstick?.value ? { unstuck: unstick.value } : {}),
          meta: { prompt_version: promptVersion, source, request_id: requestId },
          token_usage: tokens.total,
          latency_ms: latencyMs,
        },
        200
      );
    } catch (error) {
      // Details stay in the logs; the client only learns that the server failed.
      deps.log('error', 'break_task.unhandled_error', {
        request_id: requestId,
        error: describeError(error),
      });
      return reply({ success: false, error: 'Internal server error' }, 500);
    }
  };
}
