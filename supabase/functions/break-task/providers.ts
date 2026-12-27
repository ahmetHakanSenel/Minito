import {
  type ChatMessage,
  type Complete,
  type Completion,
  type ReplyFormat,
  TASK_BREAKDOWN_FORMAT,
} from './pipeline.ts';

/**
 * AI provider adapters, plus the timeout, retry and measurement policy wrapped around them.
 *
 * Kept apart from the HTTP handler so the budget logic can be tested with a fake provider, and
 * so adding a provider never means touching request handling.
 */

// Overridable through OPENAI_MODEL, so a model can be swapped by deploy rather than by release,
// and compared afterwards through the ai_model column.
// gpt-4o-mini and gpt-4.1-mini, the earlier choices, are shut down on 14 January 2027.
export const DEFAULT_OPENAI_MODEL = 'gpt-6-luna';

export const REASONING_EFFORTS = ['none', 'low', 'medium', 'high'] as const;
export type ReasoningEffort = (typeof REASONING_EFFORTS)[number];
// Always sent: the model's own default is medium, which someone waiting to start would feel.
const DEFAULT_REASONING_EFFORT: ReasoningEffort = 'none';

export function reasoningEffortOf(value: string | undefined): ReasoningEffort {
  return REASONING_EFFORTS.find((effort) => effort === value) ?? DEFAULT_REASONING_EFFORT;
}

// The client waits at most 20s, so the whole request, one repair round-trip included, must fit.
export const REQUEST_BUDGET_MS = 17_000;
const AI_CALL_TIMEOUT_MS = 9_000;
// Starting an attempt with less time than this left would only end in a timeout.
const MIN_ATTEMPT_MS = 2_500;
const RETRY_DELAY_MS = 400;
// A 7-step plan with instructions needs room; the schema's length caps keep it well below this.
const MAX_OUTPUT_TOKENS = 1000;
// Reasoning is billed and capped as output, so it needs room of its own or it cuts the plan off.
const REASONING_HEADROOM_TOKENS = 1500;

export type ProviderAdapter = {
  /** Exact model id, recorded per request so a change in quality can be traced to a model change. */
  model: string;
  /** One raw chat request. Throws on failure; the retry policy lives in `withBudget`. */
  send: (messages: ChatMessage[], signal: AbortSignal, format?: ReplyFormat) => Promise<Completion>;
};

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

// 429 is usually an exhausted quota, which a retry only makes worse.
export function isRetryableStatus(status: number): boolean {
  return status >= 500 || status === 408;
}

// Provider error bodies are logged. They are short in practice, but nothing guarantees that, and
// a body is never allowed to carry a whole request back into the logs.
const MAX_ERROR_BODY_CHARS = 300;

async function errorBody(response: Response): Promise<string> {
  const text = await response.text().catch(() => '');
  return text.slice(0, MAX_ERROR_BODY_CHARS);
}

/** The GPT-4 family takes a temperature; later models take a reasoning effort instead. */
function samplingFor(model: string, effort: ReasoningEffort): Record<string, unknown> {
  if (model.startsWith('gpt-4')) {
    return { temperature: 0.7, max_completion_tokens: MAX_OUTPUT_TOKENS };
  }
  return {
    reasoning_effort: effort,
    max_completion_tokens: MAX_OUTPUT_TOKENS + (effort === 'none' ? 0 : REASONING_HEADROOM_TOKENS),
  };
}

export function openAiProvider(
  apiKey: string,
  model = DEFAULT_OPENAI_MODEL,
  effort: ReasoningEffort = DEFAULT_REASONING_EFFORT
): ProviderAdapter {
  return {
    model,
    send: async (messages, signal, format = TASK_BREAKDOWN_FORMAT) => {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          ...samplingFor(model, effort),
          // The reply is held to the contract while it is written, so a repair round-trip, which
          // costs the person several seconds, is left for the rules a schema cannot express.
          response_format: {
            type: 'json_schema',
            json_schema: { ...format, strict: true },
          },
          // Said out loud, so a project-wide logging setting cannot start keeping people's tasks.
          store: false,
        }),
      });

      if (!response.ok) {
        throw new ProviderError(
          `OpenAI API error: ${response.status} ${await errorBody(response)}`,
          isRetryableStatus(response.status)
        );
      }

      const data = await response.json();
      const choice = data.choices?.[0];
      // The refusal text can echo the task, so only the fact is reported.
      if (choice?.message?.refusal) throw new ProviderError('OpenAI refused the request', false);
      const content: unknown = choice?.message?.content;
      if (typeof content !== 'string' || !content.trim()) {
        throw new ProviderError('No content in OpenAI response', true);
      }
      const usage = data.usage ?? {};
      // total_tokens is prompt + completion, which is what the cost is billed on. The split
      // matters because the two are priced differently, and cached prompt tokens cheaper still.
      return {
        content,
        tokenUsage: Number(usage.total_tokens) || 0,
        promptTokens: Number(usage.prompt_tokens) || 0,
        completionTokens: Number(usage.completion_tokens) || 0,
        cachedTokens: Number(usage.prompt_tokens_details?.cached_tokens) || 0,
        finishReason: typeof choice?.finish_reason === 'string' ? choice.finish_reason : undefined,
      };
    },
  };
}

export function geminiProvider(apiKey: string, model: string): ProviderAdapter {
  // v1beta is the API version that supports systemInstruction and JSON mode.
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  return {
    model,
    send: async (messages, signal) => {
      const systemText = messages
        .filter((message) => message.role === 'system')
        .map((message) => message.content)
        .join('\n\n');
      const contents = messages
        .filter((message) => message.role !== 'system')
        .map((message) => ({
          role: message.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: message.content }],
        }));

      const response = await fetch(url, {
        method: 'POST',
        signal,
        // Header auth keeps the key out of URLs, and therefore out of proxy and error logs.
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemText }] },
          contents,
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.7,
            maxOutputTokens: MAX_OUTPUT_TOKENS,
          },
        }),
      });

      if (!response.ok) {
        throw new ProviderError(
          `Gemini API error: ${response.status} ${await errorBody(response)}`,
          isRetryableStatus(response.status)
        );
      }

      const data = await response.json();
      const candidate = data.candidates?.[0];
      const parts: Array<{ text?: string }> = candidate?.content?.parts ?? [];
      const content = parts
        .map((part) => part.text ?? '')
        .join('')
        .trim();
      if (!content) {
        throw new ProviderError('No content in Gemini response', true);
      }
      const usage = data.usageMetadata ?? {};
      return {
        content,
        tokenUsage: Number(usage.totalTokenCount) || 0,
        promptTokens: Number(usage.promptTokenCount) || 0,
        completionTokens: Number(usage.candidatesTokenCount) || 0,
        cachedTokens: Number(usage.cachedContentTokenCount) || 0,
        finishReason:
          typeof candidate?.finishReason === 'string' ? candidate.finishReason : undefined,
      };
    },
  };
}

export function resolveProvider(
  name: string,
  keys: {
    openaiKey: string;
    openaiModel?: string;
    openaiEffort?: ReasoningEffort;
    geminiKey: string;
    geminiModel: string;
  }
): ProviderAdapter | null {
  if (name === 'openai' && keys.openaiKey) {
    return openAiProvider(
      keys.openaiKey,
      keys.openaiModel || DEFAULT_OPENAI_MODEL,
      keys.openaiEffort
    );
  }
  if (name === 'gemini' && keys.geminiKey) return geminiProvider(keys.geminiKey, keys.geminiModel);
  return null;
}

// Same line format as the handler's logger, so every event can be queried the same way.
function logAttempt(event: string, fields: Record<string, unknown>, rejected = false): void {
  const level = rejected ? 'error' : 'warn';
  console[level](JSON.stringify({ level, event, ...fields }));
}

/** Model time actually spent on a request, failed and timed-out attempts included. */
export type AiMeter = { aiLatencyMs: number };

export function createMeter(): AiMeter {
  return { aiLatencyMs: 0 };
}

/**
 * Adapts a provider to the pipeline: per-call timeouts, bounded retries, one shared deadline,
 * and the model-time measurement that feeds `tasks.ai_latency_ms`.
 */
export function withBudget(provider: ProviderAdapter, deadline: number, meter: AiMeter): Complete {
  return async (messages, { attempts, format }) => {
    for (let attempt = 1; attempt <= attempts; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining < MIN_ATTEMPT_MS) {
        logAttempt('break_task.ai_budget_exhausted', {
          attempt,
          attempts,
          remaining_ms: remaining,
        });
        return null;
      }

      let retry = false;
      const startedAt = performance.now();
      try {
        return await provider.send(
          messages,
          AbortSignal.timeout(Math.min(AI_CALL_TIMEOUT_MS, remaining)),
          format
        );
      } catch (error) {
        // A rejection (expired key, retired model, no credit) will not pass on its own.
        const rejected = error instanceof ProviderError && !error.retryable;
        logAttempt(
          'break_task.ai_attempt_failed',
          {
            attempt,
            attempts,
            model: provider.model,
            rejected,
            error:
              error instanceof Error ? `${error.name}: ${error.message}`.slice(0, 400) : 'unknown',
          },
          rejected
        );
        if (rejected) return null;
        retry = attempt < attempts;
      } finally {
        // Measured in the finally block, so a failed attempt still counts as model time spent.
        meter.aiLatencyMs += Math.round(performance.now() - startedAt);
      }

      if (retry) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
    return null;
  };
}

export type ProviderAccess = { ok: boolean; reason: string };

const ACCESS_TIMEOUT_MS = 4_000;
const BILLING_CODE = /credit|spend|quota|usage_limit/;

/**
 * Whether OpenAI would accept a request right now, asked without generating anything.
 *
 * An expired key once went unnoticed for ten weeks: with little traffic, no rate-based alert had
 * enough requests to fire on. The moderation endpoint is free and needs the same key; the model
 * lookup notices a retired model. An outage is not reported here, since it passes on its own.
 */
export async function checkOpenAiAccess(
  apiKey: string,
  model: string | null,
  fetchFn: typeof fetch = fetch
): Promise<ProviderAccess> {
  const headers = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
  const signal = AbortSignal.timeout(ACCESS_TIMEOUT_MS);

  const moderation = await fetchFn('https://api.openai.com/v1/moderations', {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({ model: 'omni-moderation-latest', input: 'ping' }),
  });
  const code = moderation.ok
    ? ''
    : String((await moderation.json().catch(() => null))?.error?.code);
  if (moderation.ok) await moderation.body?.cancel();
  if (moderation.status === 401 || moderation.status === 403) {
    return { ok: false, reason: `the OpenAI key was refused (${moderation.status})` };
  }
  if (moderation.status === 429 && BILLING_CODE.test(code)) {
    return { ok: false, reason: `OpenAI billing stopped the key (${code})` };
  }

  if (model) {
    const lookup = await fetchFn(`https://api.openai.com/v1/models/${encodeURIComponent(model)}`, {
      headers,
      signal,
    });
    await lookup.body?.cancel();
    if (lookup.status === 404) {
      return { ok: false, reason: `the model ${model} is not available to this key` };
    }
  }
  return { ok: true, reason: 'the OpenAI key and model are accepted' };
}
