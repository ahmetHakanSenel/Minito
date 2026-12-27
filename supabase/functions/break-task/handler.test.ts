import {
  assert,
  assertEquals,
  assertStringIncludes,
} from 'https://deno.land/std@0.168.0/testing/asserts.ts';
import {
  type BreakTaskDeps,
  createBreakTaskHandler,
  type LogLevel,
  MAX_BODY_BYTES,
  type TaskRecord,
} from './handler.ts';
import type { ModerationVerdict } from './moderation.ts';
import { PROMPT_VERSION } from './pipeline.ts';
import type { ProviderAdapter } from './providers.ts';
import { type QuotaBucket, RATE_LIMITS } from './quota.ts';
import { UNSTICK_PROMPT_VERSION } from './unstick.ts';

const TASK = 'Clean the kitchen before my parents arrive';

// Deterministic and, like a real HMAC, free of the text it was computed from.
function fakeHash(value: string): string {
  let h = 7;
  for (const char of value) h = (h * 31 + char.charCodeAt(0)) >>> 0;
  return `h${h.toString(16)}`;
}

const plan = {
  language: 'en',
  empathy_bridge: 'A visit makes every crumb look bigger.',
  first_step_hook: 'Stand in the kitchen doorway.',
  steps: [1, 2, 3].map((n) => ({
    id: `step-${n}`,
    title: `Small kitchen action ${n}`,
    instruction: 'Do this one thing and stop.',
    estimated_minutes: 2,
    difficulty: n === 1 ? 'easy' : 'medium',
  })),
  stopping_point: 'You can stop here.',
};

// Written in Turkish throughout, so the language of the text is never in doubt.
const turkishPlan = {
  language: 'tr',
  empathy_bridge: 'Misafir gelecek diye her kırıntı gözüne batıyor, çok normal.',
  first_step_hook: 'Mutfağın kapısında dur.',
  steps: [1, 2, 3].map((n) => ({
    id: `step-${n}`,
    title: `Küçük bir mutfak işi ${n}`,
    instruction: 'Sadece bunu yap ve dur.',
    estimated_minutes: 2,
    difficulty: n === 1 ? 'easy' : 'medium',
  })),
  stopping_point: 'Burada bırakabilirsin.',
};

type Harness = {
  deps: BreakTaskDeps;
  logs: Array<{ level: LogLevel; event: string; fields: Record<string, unknown> }>;
  persisted: TaskRecord[];
  /** The budgets each quota check asked for, one entry per request. */
  quotaCalls: QuotaBucket[][];
  refunds: string[][];
  providerCalls: () => number;
  moderatedInputs: string[];
  settle: () => Promise<void>;
};

function harness(
  overrides: Partial<BreakTaskDeps> = {},
  options: {
    reply?: string;
    moderation?: ModerationVerdict;
    /** Name of a limit that has run out. */
    exhausted?: string;
    quotaError?: boolean;
  } = {}
): Harness {
  const logs: Harness['logs'] = [];
  const persisted: TaskRecord[] = [];
  const quotaCalls: QuotaBucket[][] = [];
  const refunds: string[][] = [];
  const moderatedInputs: string[] = [];
  const background: Promise<unknown>[] = [];
  let calls = 0;

  const provider: ProviderAdapter = {
    model: 'fake-model',
    send: () => {
      calls += 1;
      return Promise.resolve({
        content: options.reply ?? JSON.stringify(plan),
        tokenUsage: 1500,
        promptTokens: 1200,
        completionTokens: 300,
        finishReason: 'stop',
      });
    },
  };

  const deps: BreakTaskDeps = {
    provider,
    moderator: (input) => {
      moderatedInputs.push(input);
      return Promise.resolve(options.moderation ?? { flagged: false, checked: true });
    },
    allowUnmoderated: false,
    authenticate: (token) =>
      Promise.resolve(
        token === 'user-jwt'
          ? { id: 'user-1', isGuest: false }
          : token === 'guest-jwt'
            ? { id: 'guest-1', isGuest: true }
            : null
      ),
    consumeQuotas: (buckets) => {
      quotaCalls.push(buckets);
      if (options.quotaError) return Promise.reject(new Error('PGRST000: connection refused'));
      const blocked = buckets.find((bucket) =>
        bucket.identifier.startsWith(`${options.exhausted}:`)
      );
      return Promise.resolve(
        blocked
          ? { granted: false, blockedBy: blocked.identifier, retryAfterSeconds: 900 }
          : { granted: true }
      );
    },
    refundQuotas: (identifiers) => {
      refunds.push(identifiers);
      return Promise.resolve();
    },
    hash: (value) => Promise.resolve(fakeHash(value)),
    persistTask: (record) => {
      persisted.push(record);
      return Promise.resolve();
    },
    runInBackground: (work) => {
      background.push(work);
    },
    clientIp: () => '203.0.113.7',
    log: (level, event, fields) => logs.push({ level, event, fields }),
    newRequestId: () => '00000000-0000-4000-8000-000000000001',
    ...overrides,
  };

  return {
    deps,
    logs,
    persisted,
    quotaCalls,
    refunds,
    moderatedInputs,
    providerCalls: () => calls,
    settle: async () => {
      await Promise.all(background);
    },
  };
}

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('https://edge.test/break-task', {
    method: 'POST',
    headers: { Authorization: 'Bearer user-jwt', 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

async function call(h: Harness, req: Request) {
  const response = await createBreakTaskHandler(h.deps)(req);
  await h.settle();
  return { status: response.status, headers: response.headers, body: await response.json() };
}

Deno.test('a valid request returns the plan with its server-issued request id', async () => {
  const h = harness();
  const { status, headers, body } = await call(h, post({ input: TASK }));

  assertEquals(status, 200);
  assertEquals(body.success, true);
  assertEquals(body.meta, {
    prompt_version: PROMPT_VERSION,
    source: 'model',
    request_id: '00000000-0000-4000-8000-000000000001',
  });
  assertEquals(headers.get('x-request-id'), '00000000-0000-4000-8000-000000000001');
  assertEquals(h.providerCalls(), 1);
});

Deno.test(
  'telemetry is written once, keyed by the server id, and never holds the task text',
  async () => {
    const h = harness();
    await call(h, post({ input: `  ${TASK}  `, request_id: crypto.randomUUID() }));

    assertEquals(h.persisted.length, 1);
    const [record] = h.persisted;
    assertEquals(record.request_id, '00000000-0000-4000-8000-000000000001');
    assertEquals(record.user_id, 'user-1');
    assertEquals(record.input_hash, fakeHash(TASK));
    assertEquals(record.breakdown_source, 'model');
    assertEquals(record.token_usage, 1500);
    assert(!JSON.stringify(record).includes('parents'), 'the task text must not be persisted');

    const completed = h.logs.find((entry) => entry.event === 'break_task.completed');
    assert(completed);
    assert(!JSON.stringify(h.logs).includes('parents'), 'the task text must not be logged');
  }
);

Deno.test('a request without a user JWT is rejected before any work', async () => {
  const h = harness();
  for (const authorization of ['', 'Bearer anon-key', 'Basic user-jwt']) {
    const { status } = await call(h, post({ input: TASK }, { Authorization: authorization }));
    assertEquals(status, 401, authorization);
  }
  assertEquals(h.quotaCalls.length, 0);
  assertEquals(h.moderatedInputs.length, 0);
  assertEquals(h.providerCalls(), 0);
});

Deno.test('an Auth outage is a 503, never a 401 that would sign everyone out', async () => {
  const h = harness({
    authenticate: () => Promise.reject(new Error('AuthRetryableFetchError (502): Bad Gateway')),
  });
  const { status, body } = await call(h, post({ input: TASK }));

  assertEquals(status, 503);
  assertEquals(body.success, false);
  assertEquals(h.providerCalls(), 0);
  assertEquals(
    h.logs.map((entry) => entry.event),
    ['break_task.auth_unavailable']
  );
});

Deno.test('the bearer scheme is matched case-insensitively', async () => {
  const h = harness();
  const { status } = await call(h, post({ input: TASK }, { Authorization: 'bearer user-jwt' }));
  assertEquals(status, 200);
});

Deno.test('a whitespace-only task fails validation instead of reaching the model', async () => {
  const h = harness();
  for (const body of [{ input: '     ' }, { input: '\n\t' }, {}, 'not json']) {
    const { status, body: reply } = await call(h, post(body));
    assertEquals(status, 400, JSON.stringify(body));
    assertEquals(reply.fallback_reason, 'VALIDATION');
  }
  assertEquals(h.providerCalls(), 0);
});

Deno.test('a task over 1000 characters after trimming is rejected', async () => {
  const h = harness();
  assertEquals((await call(h, post({ input: 'a'.repeat(1001) }))).status, 400);
  assertEquals((await call(h, post({ input: `  ${'a'.repeat(1000)}  ` }))).status, 200);
});

Deno.test('an exhausted budget is a 429 that says what ran out and when it opens', async () => {
  const h = harness({}, { exhausted: 'accountDay' });
  const { status, headers, body } = await call(h, post({ input: TASK }));

  assertEquals(status, 429);
  assertEquals(body.fallback_reason, 'RATE_DOWN');
  assertEquals(body.limit, { scope: 'account', retry_after_seconds: 900, is_guest: false });
  assertEquals(headers.get('retry-after'), '900');
  assertEquals(h.providerCalls(), 0);
  assertEquals(h.persisted.length, 0);
});

Deno.test(
  'all budgets are charged in one call, so none is spent on a refused request',
  async () => {
    const h = harness();
    await call(h, post({ input: TASK }, { 'x-device-id': 'a'.repeat(64) }));

    assertEquals(h.quotaCalls.length, 1);
    assertEquals(
      h.quotaCalls[0].map((bucket) => bucket.identifier.split(':')[0]),
      ['accountHour', 'accountDay', 'deviceDay', 'networkHour', 'networkDay', 'systemDay']
    );
  }
);

Deno.test('a guest is served, on guest limits, and told so when they run out', async () => {
  const served = harness();
  const guest = { Authorization: 'Bearer guest-jwt', 'x-device-id': 'b'.repeat(64) };
  assertEquals((await call(served, post({ input: TASK }, guest))).status, 200);

  const refused = harness({}, { exhausted: 'guestDeviceDay' });
  const { status, body } = await call(refused, post({ input: TASK }, guest));
  assertEquals(status, 429);
  assertEquals(body.limit, { scope: 'device', retry_after_seconds: 900, is_guest: true });
});

Deno.test(
  'neither the address nor the device id reaches a counter or a log as it was sent',
  async () => {
    const device = 'c'.repeat(64);
    const h = harness({}, { exhausted: 'networkHour' });
    await call(h, post({ input: TASK }, { 'x-device-id': device }));

    const seen = JSON.stringify([h.quotaCalls, h.logs]);
    assert(!seen.includes(device));
    assert(!seen.includes('203.0.113.7'));
  }
);

Deno.test('an account out of plans cannot use up the moderation service', async () => {
  // Counts like the real function: nothing is charged unless every budget has room.
  const used = new Map<string, number>();
  const h = harness({
    consumeQuotas: (buckets) => {
      const full = buckets.find(({ identifier, max }) => (used.get(identifier) ?? 0) >= max);
      if (full) {
        return Promise.resolve({
          granted: false,
          blockedBy: full.identifier,
          retryAfterSeconds: 900,
        });
      }
      for (const { identifier } of buckets) used.set(identifier, (used.get(identifier) ?? 0) + 1);
      return Promise.resolve({ granted: true });
    },
  });
  const ask = () => call(h, post({ input: TASK }, { 'x-device-id': 'a1'.repeat(32) }));
  const served = RATE_LIMITS.accountHour.max;
  const checked = RATE_LIMITS.refusedCheckHour.max;

  const statuses: number[] = [];
  for (let n = 0; n < served + checked + 10; n++) {
    statuses.push((await ask()).status);
  }

  assertEquals(statuses.filter((status) => status === 200).length, served);
  assertEquals(h.moderatedInputs.length, served + checked);
  // Still told that plans are out, not that the check is.
  const last = await ask();
  assertEquals(last.status, 429);
  assertEquals(last.body.limit.scope, 'account');
});

Deno.test('a request that will be served is always checked first', async () => {
  const h = harness({}, { exhausted: 'refusedCheckHour' });
  const { status } = await call(h, post({ input: TASK }));

  assertEquals(status, 200);
  assertEquals(h.moderatedInputs, [TASK]);
});

Deno.test('a failing quota check fails open and is logged as an error', async () => {
  const h = harness({}, { quotaError: true });
  const { status } = await call(h, post({ input: TASK }));

  assertEquals(status, 200);
  const failures = h.logs.filter((entry) => entry.event === 'break_task.quota_check_failed');
  assertEquals(
    failures.map((entry) => entry.level),
    ['error']
  );
});

Deno.test('flagged content wins over an exhausted quota and never reaches the model', async () => {
  const h = harness(
    {},
    { moderation: { flagged: true, checked: true, selfHarm: true }, exhausted: 'accountDay' }
  );
  const { status, body } = await call(h, post({ input: TASK }));

  assertEquals(status, 200);
  assertEquals(body, { success: false, fallback_reason: 'CONTENT_FLAGGED', crisis: true });
  assertEquals(h.providerCalls(), 0);
  assertEquals(
    h.persisted.map((record) => record.fallback_reason),
    ['CONTENT_FLAGGED']
  );
});

// Moderation flags hate, harassment, violence and sexual content as well as self-harm. Only
// self-harm calls for crisis support; the rest are still refused, but not as a crisis.
Deno.test('only self-harm is treated as a crisis', async () => {
  const h = harness({}, { moderation: { flagged: true, checked: true, selfHarm: false } });
  const { status, body } = await call(h, post({ input: TASK }));

  assertEquals(status, 200);
  assertEquals(body, { success: false, fallback_reason: 'CONTENT_FLAGGED', crisis: false });
  assertEquals(h.providerCalls(), 0);
  // Recorded the same way, so the SLIs keep counting it as a correct refusal.
  assertEquals(
    h.persisted.map((record) => record.fallback_reason),
    ['CONTENT_FLAGGED']
  );
});

// Withholding support from someone who needed it is a far worse error than offering it to
// someone who did not, so a verdict whose categories could not be read counts as a crisis.
Deno.test('a flag whose categories are unknown is treated as a crisis', async () => {
  const h = harness({}, { moderation: { flagged: true, checked: true } });
  const { body } = await call(h, post({ input: TASK }));

  assertEquals(body.crisis, true);
});

Deno.test('a body larger than any task is refused before it is read', async () => {
  const h = harness();
  const { status } = await call(h, post({ input: 'x'.repeat(MAX_BODY_BYTES * 2) }));

  assertEquals(status, 413);
  assertEquals(h.quotaCalls, []);
  assertEquals(h.moderatedInputs, []);
  assertEquals(h.providerCalls(), 0);
});

Deno.test(
  'the language recorded is the one the plan was written in, not the one it claims',
  async () => {
    // A Turkish plan that labels itself English.
    const mislabelled = JSON.stringify({ ...turkishPlan, language: 'en' });
    const h = harness({}, { reply: mislabelled });
    await call(h, post({ input: 'Mutfağı toplamam lazım' }));

    assertEquals(h.persisted[0].response_language, 'tr');
    assertEquals(h.persisted[0].language_match, true);
  }
);

Deno.test('moderation sees the normalized task', async () => {
  const h = harness();
  await call(h, post({ input: 'Clean   the\n\nkitchen' }));
  assertEquals(h.moderatedInputs, ['Clean the kitchen']);
});

Deno.test('a skipped moderation check is served but logged', async () => {
  const h = harness({}, { moderation: { flagged: false, checked: false, reason: 'timeout' } });
  const { status } = await call(h, post({ input: TASK }));

  assertEquals(status, 200);
  const skipped = h.logs.find((entry) => entry.event === 'break_task.moderation_skipped');
  assertEquals(skipped?.fields.reason, 'timeout');
});

Deno.test('a deployment without moderation answers 503 even to anonymous probes', async () => {
  const h = harness({ moderator: null });
  const { status, body } = await call(h, post({ input: TASK }, { Authorization: '' }));

  assertEquals(status, 503);
  assertEquals(body.fallback_reason, 'MOD_DOWN');
});

Deno.test('running unmoderated is possible only when the deployment opts in', async () => {
  const h = harness({ moderator: null, allowUnmoderated: true });
  assertEquals((await call(h, post({ input: TASK }))).status, 200);
});

Deno.test('a deployment without a provider answers 503 AI_DOWN', async () => {
  const h = harness({ provider: null });
  const { status, body } = await call(h, post({ input: TASK }, { Authorization: '' }));

  assertEquals(status, 503);
  assertEquals(body.fallback_reason, 'AI_DOWN');
});

Deno.test('an unreachable provider is reported as AI_DOWN and still recorded', async () => {
  const provider: ProviderAdapter = {
    model: 'fake-model',
    send: () => Promise.reject(new Error('connection reset')),
  };
  const h = harness({ provider });
  const { status, body } = await call(h, post({ input: TASK }));

  assertEquals(status, 503);
  assertEquals(body.fallback_reason, 'AI_DOWN');
  assertEquals(
    h.persisted.map((record) => record.fallback_reason),
    ['AI_DOWN']
  );
});

Deno.test('a request that produced no plan is not charged to the person', async () => {
  const provider: ProviderAdapter = {
    model: 'fake-model',
    send: () => Promise.reject(new Error('connection reset')),
  };
  const down = harness({ provider });
  await call(down, post({ input: TASK }));
  assertEquals(down.refunds, [['accountHour:user-1', 'accountDay:user-1']]);

  const flagged = harness({}, { moderation: { flagged: true, checked: true, selfHarm: true } });
  await call(flagged, post({ input: TASK }));
  assertEquals(flagged.refunds.length, 1);
});

Deno.test('nothing is refunded that was not charged, or that bought a plan', async () => {
  const served = harness();
  await call(served, post({ input: TASK }));

  const flagged: ModerationVerdict = { flagged: true, checked: true, selfHarm: true };
  const refused = harness({}, { moderation: flagged, exhausted: 'accountDay' });
  await call(refused, post({ input: TASK }));
  const unchecked = harness({}, { moderation: flagged, quotaError: true });
  await call(unchecked, post({ input: TASK }));

  assertEquals([...served.refunds, ...refused.refunds, ...unchecked.refunds], []);
});

Deno.test('an unusable model reply still yields a plan, marked as the fallback', async () => {
  const h = harness({}, { reply: '{"nope": true}' });
  const { status, body } = await call(h, post({ input: TASK }));

  assertEquals(status, 200);
  assertEquals(body.meta.source, 'fallback');
  assertEquals(h.providerCalls(), 2);
  assertEquals(h.persisted[0].response_language, null);
  assertEquals(h.persisted[0].language_match, null);
});

// A short task the server cannot read used to fall back to English whatever the app was set
// to, which is how a Turkish user ended up with an English plan.
Deno.test('a fallback for an unreadable task follows the language the app declared', async () => {
  const h = harness({}, { reply: '{"nope": true}' });
  const { status, body } = await call(h, post({ input: 'kargo', language: 'tr' }));

  assertEquals(status, 200);
  assertEquals(body.meta.source, 'fallback');
  assertEquals(body.breakdown.language, 'tr');
});

Deno.test('the app language never overrides a task that speaks for itself', async () => {
  const h = harness({}, { reply: '{"nope": true}' });
  const { body } = await call(h, post({ input: 'I need to clean the kitchen', language: 'tr' }));

  assertEquals(body.breakdown.language, 'en');
});

// Declaring a language makes the model's choice measurable. Without one, an unreadable task
// left nothing to hold the model to and the request went unscored.
Deno.test('a model that ignores the declared language is scored as a mismatch', async () => {
  const h = harness();
  await call(h, post({ input: 'kargo', language: 'tr' }));

  // The harness answers in English; the request asked for Turkish.
  assertEquals(h.persisted[0].response_language, 'en');
  assertEquals(h.persisted[0].language_match, false);
});

Deno.test('an unreadable task with no declared language is still not scored', async () => {
  const h = harness();
  await call(h, post({ input: 'kargo' }));

  assertEquals(h.persisted[0].language_match, null);
});

Deno.test(
  'a request without a declared language is accepted, as older clients send none',
  async () => {
    const h = harness();
    const { status } = await call(h, post({ input: TASK }));

    assertEquals(status, 200);
  }
);

Deno.test('a language the server does not speak is rejected as a bad request', async () => {
  const h = harness();
  const { status, body } = await call(h, post({ input: TASK, language: 'de' }));

  assertEquals(status, 400);
  assertEquals(body.fallback_reason, 'VALIDATION');
});

Deno.test(
  'an unexpected failure returns a generic 500 and logs only the error summary',
  async () => {
    const h = harness({
      hash: () => Promise.reject(new Error('crypto exploded')),
    });
    const { status, body } = await call(h, post({ input: TASK }));

    assertEquals(status, 500);
    assertEquals(body, { success: false, error: 'Internal server error' });
    const failure = h.logs.find((entry) => entry.event === 'break_task.unhandled_error');
    assertStringIncludes(String(failure?.fields.error), 'crypto exploded');
  }
);

Deno.test('only POST is served, and the preflight is answered without work', async () => {
  const h = harness();
  const handler = createBreakTaskHandler(h.deps);

  const preflight = await handler(
    new Request('https://edge.test/break-task', { method: 'OPTIONS' })
  );
  assertEquals(preflight.status, 204);
  assertStringIncludes(preflight.headers.get('Access-Control-Allow-Methods') ?? '', 'POST');

  const get = await handler(new Request('https://edge.test/break-task', { method: 'GET' }));
  assertEquals(get.status, 405);
  assertEquals(get.headers.get('Allow'), 'POST, OPTIONS');
  await get.body?.cancel();
});

const stuck = { title: 'Wipe the counter', instruction: 'All of it.', reason: 'dread' };
const unstuck = {
  language: 'en',
  note: 'Stopping here tells us the step was wrong, not you.',
  steps: plan.steps.slice(0, 2),
};

Deno.test('a stuck step is answered with smaller steps, never with a new plan', async () => {
  const h = harness({}, { reply: JSON.stringify(unstuck) });
  const { status, body } = await call(h, post({ input: TASK, stuck }));

  assertEquals(status, 200);
  assertEquals(body.unstuck, unstuck);
  assertEquals(body.breakdown, undefined);
  assertEquals(body.meta.prompt_version, UNSTICK_PROMPT_VERSION);
  // Moderation has to see everything the model does.
  assertEquals(h.moderatedInputs, [`${TASK}\nWipe the counter\nAll of it.`]);
  assertEquals(h.persisted[0].prompt_version, UNSTICK_PROMPT_VERSION);
  assert(!JSON.stringify(h.logs).includes('counter'), 'the step text must not be logged');
});

Deno.test('help with a step never costs a person one of their plans', async () => {
  const h = harness({}, { reply: JSON.stringify(unstuck), exhausted: 'guestDay' });
  const { status } = await call(
    h,
    post(
      { input: TASK, stuck },
      { Authorization: 'Bearer guest-jwt', 'x-device-id': 'd'.repeat(64) }
    )
  );

  assertEquals(status, 200);
  const charged = h.quotaCalls[0].map((bucket) => bucket.identifier.split(':')[0]);
  assert(charged.includes('guestUnstickDay') && charged.includes('guestUnstickDeviceDay'));
  // The database refuses more than ten budgets in one call.
  assert(charged.length <= 10);
});

Deno.test('a stuck step the model cannot help with is left to the app', async () => {
  const h = harness({}, { reply: '{"nope": true}' });
  const { status, body } = await call(h, post({ input: TASK, stuck }));

  assertEquals(status, 200);
  assertEquals(body.meta.source, 'fallback');
  assertEquals(body.unstuck, undefined);
  assertEquals(body.breakdown, undefined);
});

Deno.test('a reason the server does not know is a bad request', async () => {
  const h = harness();
  const { status } = await call(h, post({ input: TASK, stuck: { ...stuck, reason: 'lazy' } }));
  assertEquals(status, 400);
  assertEquals(h.providerCalls(), 0);
});
