/**
 * Database tests: every migration applied in order to a real Postgres, then the security and
 * concurrency guarantees the app relies on, checked from the roles a client actually gets.
 *
 *   docker run -d --name minito-test-db -e POSTGRES_PASSWORD=postgres -p 54329:5432 postgres:15-alpine
 *   npm run test:db
 *
 * DATABASE_URL points at any Postgres the tests may create a database in (CI uses a service
 * container). Each run starts from an empty database.
 */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import pg from 'pg';

const ADMIN_URL =
  process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:54329/postgres';
const TEST_DATABASE = 'minito_migrations_test';
const SUPABASE_DIR = new URL('../', import.meta.url);
const REPO_DIR = new URL('../../', import.meta.url);

/** @type {pg.Pool} */
let pool;

before(async () => {
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${TEST_DATABASE} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${TEST_DATABASE}`);
  await admin.end();

  const url = new URL(ADMIN_URL);
  url.pathname = `/${TEST_DATABASE}`;
  pool = new pg.Pool({ connectionString: url.toString(), max: 64 });

  await pool.query(await readFile(new URL('tests/bootstrap.sql', SUPABASE_DIR), 'utf8'));
  const migrations = (await readdir(new URL('migrations/', SUPABASE_DIR)))
    .filter((file) => file.endsWith('.sql'))
    .sort();
  for (const file of migrations) {
    try {
      await pool.query(await readFile(new URL(`migrations/${file}`, SUPABASE_DIR), 'utf8'));
    } catch (error) {
      throw new Error(`${file} failed to apply: ${error.message}`);
    }
  }
});

after(async () => {
  await pool?.end();
});

// ─── Helpers ────────────────────────────────────────────────────────────────────────────────────

async function createUser() {
  const { rows } = await pool.query('INSERT INTO auth.users DEFAULT VALUES RETURNING id');
  return rows[0].id;
}

async function insertTask(userId, requestId) {
  await pool.query(
    `INSERT INTO public.tasks (user_id, request_id, input_hash, latency_ms)
     VALUES ($1, $2, 'hash', 100)`,
    [userId, requestId]
  );
}

/**
 * Runs `fn` inside a transaction as `role`, optionally as a signed-in user, then rolls back.
 * Postgres aborts a transaction at its first error, so a block should expect at most one.
 */
async function as(role, userId, fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SET LOCAL ROLE ${role}`);
    if (userId) {
      await client.query("SELECT set_config('request.jwt.claim.sub', $1, true)", [userId]);
    }
    return await fn(client);
  } finally {
    await client.query('ROLLBACK').catch(() => {});
    client.release();
  }
}

/** One committed quota call as the service role, on its own connection. */
async function consumeQuota(identifier, max, windowInterval = '1 hour') {
  const client = await pool.connect();
  try {
    await client.query('SET ROLE service_role');
    const { rows } = await client.query(
      'SELECT public.check_and_consume_quota($1, $2, $3::interval) AS granted',
      [identifier, max, windowInterval]
    );
    return rows[0].granted;
  } finally {
    await client.query('RESET ROLE').catch(() => {});
    client.release();
  }
}

async function counter(identifier) {
  const { rows } = await pool.query(
    'SELECT request_count FROM public.rate_limits WHERE identifier = $1',
    [identifier]
  );
  return rows[0]?.request_count;
}

const PERMISSION_DENIED = { code: '42501' };
const INVALID_PARAMETER = { code: '22023' };
const UNIQUE_VIOLATION = { code: '23505' };

// ─── Quota ──────────────────────────────────────────────────────────────────────────────────────

describe('check_and_consume_quota', () => {
  test('grants up to the limit, then refuses without growing the counter', async () => {
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await consumeQuota('user:sequential', 3));

    assert.deepEqual(results, [true, true, true, false, false, false]);
    assert.equal(await counter('user:sequential'), 4);
  });

  test('an expired window starts again at one', async () => {
    for (let i = 0; i < 4; i++) await consumeQuota('user:window', 3);
    await pool.query(
      "UPDATE public.rate_limits SET window_start = NOW() - INTERVAL '2 hours' WHERE identifier = 'user:window'"
    );

    assert.equal(await consumeQuota('user:window', 3), true);
    assert.equal(await counter('user:window'), 1);
  });

  test('concurrent requests for a new identifier never exceed the limit', async () => {
    const results = await Promise.all(
      Array.from({ length: 60 }, () => consumeQuota('ip:burst-new', 20))
    );

    assert.equal(results.filter(Boolean).length, 20);
    assert.equal(await counter('ip:burst-new'), 21);
  });

  test('concurrent requests for an existing identifier never exceed the limit', async () => {
    await consumeQuota('ip:burst-existing', 20);
    const results = await Promise.all(
      Array.from({ length: 60 }, () => consumeQuota('ip:burst-existing', 20))
    );

    assert.equal(results.filter(Boolean).length, 19);
  });

  test('a lowered limit applies to a counter that is already past it', async () => {
    for (let i = 0; i < 10; i++) await consumeQuota('user:lowered', 50);
    assert.equal(await consumeQuota('user:lowered', 5), false);
    assert.equal(await counter('user:lowered'), 6);
  });

  test('rejects invalid arguments', async () => {
    for (const [identifier, max, windowInterval] of [
      ['', 3, '1 hour'],
      ['x'.repeat(129), 3, '1 hour'],
      ['user:x', 0, '1 hour'],
      ['user:x', 1_000_001, '1 hour'],
      ['user:x', 3, '0 seconds'],
      ['user:x', 3, '-1 hour'],
    ]) {
      await assert.rejects(consumeQuota(identifier, max, windowInterval), INVALID_PARAMETER);
    }
  });

  test('cleanup removes only windows older than the retention', async () => {
    await consumeQuota('user:stale', 3);
    await consumeQuota('user:fresh', 3);
    await pool.query(
      "UPDATE public.rate_limits SET window_start = NOW() - INTERVAL '3 days' WHERE identifier = 'user:stale'"
    );
    const deleted = await as('service_role', null, async (client) => {
      const { rows } = await client.query('SELECT public.cleanup_rate_limits() AS n');
      const { rows: left } = await client.query(
        "SELECT identifier FROM public.rate_limits WHERE identifier IN ('user:stale', 'user:fresh')"
      );
      return { n: rows[0].n, left: left.map((row) => row.identifier) };
    });

    assert.equal(deleted.n, 1);
    assert.deepEqual(deleted.left, ['user:fresh']);
  });

  test('clients can neither call it nor read the counters', async () => {
    const user = await createUser();
    for (const role of ['anon', 'authenticated']) {
      await assert.rejects(
        as(role, user, (client) =>
          client.query("SELECT public.check_and_consume_quota('user:victim', 1, '1 hour')")
        ),
        PERMISSION_DENIED
      );
      await assert.rejects(
        as(role, user, (client) => client.query('SELECT * FROM public.rate_limits')),
        PERMISSION_DENIED
      );
      await assert.rejects(
        as(role, user, (client) => client.query('SELECT public.cleanup_rate_limits()')),
        PERMISSION_DENIED
      );
    }
  });
});

// ─── Layered quotas ─────────────────────────────────────────────────────────────────────────────

/** One committed call. Each budget is [identifier, limit, window]. */
async function consumeQuotas(...budgets) {
  const client = await pool.connect();
  try {
    await client.query('SET ROLE service_role');
    const { rows } = await client.query(
      'SELECT * FROM public.consume_quotas($1::text[], $2::int[], $3::text[]::interval[])',
      [budgets.map((b) => b[0]), budgets.map((b) => b[1]), budgets.map((b) => b[2] ?? '1 hour')]
    );
    return rows[0];
  } finally {
    await client.query('RESET ROLE').catch(() => {});
    client.release();
  }
}

describe('consume_quotas', () => {
  test('a refusal charges nothing, whichever budget refused', async () => {
    await consumeQuotas(['t1:network', 1]);

    const refused = await consumeQuotas(['t1:account', 5], ['t1:network', 1], ['t1:system', 100]);

    assert.equal(refused.granted, false);
    assert.equal(refused.blocked_by, 't1:network');
    assert.ok(refused.retry_after_seconds > 3500 && refused.retry_after_seconds <= 3600);
    // The person was turned away by their network, so their own allowance is untouched.
    assert.equal(await counter('t1:account'), 0);
    assert.equal(await counter('t1:system'), 0);
    assert.equal(await counter('t1:network'), 1);
  });

  test('names the budget that stays closed the longest', async () => {
    await consumeQuotas(['t2:hour', 1, '1 hour'], ['t2:day', 1, '1 day']);
    const refused = await consumeQuotas(['t2:hour', 1, '1 hour'], ['t2:day', 1, '1 day']);

    assert.equal(refused.blocked_by, 't2:day');
    assert.ok(refused.retry_after_seconds > 86_000);
  });

  test('each budget restarts on its own window', async () => {
    await consumeQuotas(['t3:hour', 1, '1 hour'], ['t3:day', 5, '1 day']);
    await pool.query(
      "UPDATE public.rate_limits SET window_start = NOW() - INTERVAL '2 hours' WHERE identifier LIKE 't3:%'"
    );

    const next = await consumeQuotas(['t3:hour', 1, '1 hour'], ['t3:day', 5, '1 day']);

    assert.equal(next.granted, true);
    assert.equal(await counter('t3:hour'), 1);
    assert.equal(await counter('t3:day'), 2);
  });

  test('concurrent requests never pass a shared limit, nor charge the ones refused', async () => {
    const results = await Promise.all(
      Array.from({ length: 60 }, (_, i) => consumeQuotas([`t4:person-${i}`, 5], ['t4:home', 20]))
    );

    assert.equal(results.filter((row) => row.granted).length, 20);
    assert.equal(await counter('t4:home'), 20);
    const { rows } = await pool.query(
      "SELECT sum(request_count)::int AS charged FROM public.rate_limits WHERE identifier LIKE 't4:person-%'"
    );
    assert.equal(rows[0].charged, 20);
  });

  test('requests naming the same budgets in opposite orders do not deadlock', async () => {
    const results = await Promise.all(
      Array.from({ length: 60 }, (_, i) =>
        i % 2 === 0
          ? consumeQuotas(['t5:a', 1000], ['t5:b', 1000], ['t5:c', 1000])
          : consumeQuotas(['t5:c', 1000], ['t5:b', 1000], ['t5:a', 1000])
      )
    );

    assert.ok(results.every((row) => row.granted));
    assert.equal(await counter('t5:b'), 60);
  });

  test('a refund gives one unit back, never below zero', async () => {
    await consumeQuotas(['t7:a', 5], ['t7:b', 5]);
    const refund = () => pool.query("SELECT public.refund_quotas('{t7:a,t7:missing}')");
    await refund();
    await refund();
    assert.equal(await counter('t7:a'), 0);
    assert.equal(await counter('t7:b'), 1);
  });

  test('charges and refunds of the same budgets do not deadlock', async () => {
    const results = await Promise.all(
      Array.from({ length: 60 }, (_, i) =>
        i % 2 === 0
          ? consumeQuotas(['t8:a', 1000], ['t8:b', 1000], ['t8:c', 1000])
          : pool.query("SELECT public.refund_quotas('{t8:c,t8:b,t8:a}')")
      )
    );
    assert.equal(results.length, 60);
  });

  test('rejects malformed budgets', async () => {
    const invalid = [
      [],
      [['', 1]],
      [['t6:x', 0]],
      [['t6:x', 1, '0 seconds']],
      [
        ['t6:x', 1],
        ['t6:x', 1],
      ],
    ];
    for (const budgets of invalid) {
      await assert.rejects(consumeQuotas(...budgets), INVALID_PARAMETER, JSON.stringify(budgets));
    }
  });

  test('clients cannot call it', async () => {
    const user = await createUser();
    for (const role of ['anon', 'authenticated']) {
      await assert.rejects(
        as(role, user, (client) =>
          client.query(
            "SELECT * FROM public.consume_quotas('{accountDay:victim}', '{1}', '{1 day}')"
          )
        ),
        PERMISSION_DENIED
      );
      await assert.rejects(
        as(role, user, (client) => client.query("SELECT public.refund_quotas('{accountDay:me}')")),
        PERMISSION_DENIED
      );
    }
  });
});

// ─── Guest accounts ─────────────────────────────────────────────────────────────────────────────

describe('cleanup_stale_guests', () => {
  async function account({ guest, createdDaysAgo, seenDaysAgo }) {
    const { rows } = await pool.query(
      `INSERT INTO auth.users (is_anonymous, created_at)
       VALUES ($1, NOW() - make_interval(days => $2)) RETURNING id`,
      [guest, createdDaysAgo]
    );
    if (seenDaysAgo !== undefined) {
      await pool.query(
        `INSERT INTO auth.sessions (user_id, created_at, updated_at, refreshed_at)
         VALUES ($1, NOW() - make_interval(days => $2), NOW() - make_interval(days => $2),
                 (NOW() AT TIME ZONE 'UTC') - make_interval(days => $3))`,
        [rows[0].id, createdDaysAgo, seenDaysAgo]
      );
    }
    return rows[0].id;
  }

  test('removes only guests nobody has used, with everything they owned', async () => {
    const abandoned = await account({ guest: true, createdDaysAgo: 200, seenDaysAgo: 120 });
    const signedOut = await account({ guest: true, createdDaysAgo: 200 });
    const loyalGuest = await account({ guest: true, createdDaysAgo: 400, seenDaysAgo: 2 });
    const newGuest = await account({ guest: true, createdDaysAgo: 1 });
    const oldMember = await account({ guest: false, createdDaysAgo: 900, seenDaysAgo: 800 });
    await pool.query(
      "INSERT INTO public.task_breakdowns (user_id, title, steps) VALUES ($1, 'A task', '[]')",
      [abandoned]
    );

    await pool.query('SELECT public.cleanup_stale_guests()');

    const { rows } = await pool.query('SELECT id FROM auth.users WHERE id = ANY ($1)', [
      [abandoned, signedOut, loyalGuest, newGuest, oldMember],
    ]);
    assert.deepEqual(rows.map((row) => row.id).sort(), [loyalGuest, newGuest, oldMember].sort());
    const plans = await pool.query('SELECT 1 FROM public.task_breakdowns WHERE user_id = $1', [
      abandoned,
    ]);
    assert.equal(plans.rowCount, 0);
  });

  test('refuses a period short enough to delete people who are using the app', async () => {
    await assert.rejects(
      pool.query("SELECT public.cleanup_stale_guests('1 day')"),
      INVALID_PARAMETER
    );
  });

  test('clients cannot call it', async () => {
    const user = await createUser();
    await assert.rejects(
      as('authenticated', user, (client) => client.query('SELECT public.cleanup_stale_guests()')),
      PERMISSION_DENIED
    );
  });
});

// ─── Account deletion ───────────────────────────────────────────────────────────────────────────

describe('account deletion', () => {
  test('removes owned rows but keeps quota counters', async () => {
    const user = await createUser();
    await insertTask(user, `req-${user}`);
    await pool.query(
      "INSERT INTO public.task_breakdowns (user_id, title, steps) VALUES ($1, 'A task', '[]')",
      [user]
    );
    await consumeQuota(`user:${user}`, 20);

    await pool.query('DELETE FROM auth.users WHERE id = $1', [user]);

    const { rows } = await pool.query(
      `SELECT
         (SELECT count(*) FROM public.tasks WHERE user_id = $1)::int AS tasks,
         (SELECT count(*) FROM public.task_breakdowns WHERE user_id = $1)::int AS breakdowns`,
      [user]
    );
    assert.deepEqual(rows[0], { tasks: 0, breakdowns: 0 });
    assert.equal(await counter(`user:${user}`), 1);
  });
});

// ─── Row Level Security ─────────────────────────────────────────────────────────────────────────

describe('task_breakdowns', () => {
  test('each user sees and changes only their own rows', async () => {
    const alice = await createUser();
    const bob = await createUser();
    const { rows } = await pool.query(
      "INSERT INTO public.task_breakdowns (user_id, title, steps) VALUES ($1, 'Bob task', '[]') RETURNING id",
      [bob]
    );
    const bobsRow = rows[0].id;

    const view = await as('authenticated', alice, async (client) => {
      await client.query("INSERT INTO public.task_breakdowns (title, steps) VALUES ('Mine', '[]')");
      const visible = await client.query('SELECT user_id FROM public.task_breakdowns');
      const updated = await client.query(
        "UPDATE public.task_breakdowns SET title = 'hijacked' WHERE id = $1",
        [bobsRow]
      );
      const deleted = await client.query('DELETE FROM public.task_breakdowns WHERE id = $1', [
        bobsRow,
      ]);
      return {
        owners: visible.rows.map((row) => row.user_id),
        updated: updated.rowCount,
        deleted: deleted.rowCount,
      };
    });

    assert.deepEqual(view, { owners: [alice], updated: 0, deleted: 0 });
  });

  test('a row cannot be created on behalf of another user', async () => {
    const alice = await createUser();
    const bob = await createUser();
    await assert.rejects(
      as('authenticated', alice, (client) =>
        client.query(
          "INSERT INTO public.task_breakdowns (user_id, title, steps) VALUES ($1, 'x', '[]')",
          [bob]
        )
      ),
      PERMISSION_DENIED
    );
  });

  test('anonymous callers see nothing', async () => {
    const user = await createUser();
    await pool.query(
      "INSERT INTO public.task_breakdowns (user_id, title, steps) VALUES ($1, 'x', '[]')",
      [user]
    );
    const count = await as('anon', null, async (client) => {
      const { rows } = await client.query('SELECT count(*)::int AS n FROM public.task_breakdowns');
      return rows[0].n;
    });
    assert.equal(count, 0);
  });
});

describe('tasks (telemetry)', () => {
  test('is invisible and unwritable to clients', async () => {
    const user = await createUser();
    await insertTask(user, `req-visible-${user}`);

    const visible = await as('authenticated', user, async (client) => {
      const { rows } = await client.query('SELECT count(*)::int AS n FROM public.tasks');
      return rows[0].n;
    });
    assert.equal(visible, 0);

    await assert.rejects(
      as('authenticated', user, (client) =>
        client.query(
          "INSERT INTO public.tasks (user_id, input_hash, feedback_score) VALUES ($1, 'h', 'helpful')",
          [user]
        )
      ),
      PERMISSION_DENIED
    );
  });

  test('request ids are unique, so a retried insert cannot duplicate a row', async () => {
    const user = await createUser();
    await insertTask(user, `req-once-${user}`);
    await assert.rejects(insertTask(user, `req-once-${user}`), UNIQUE_VIOLATION);
  });

  test('personal data without a purpose is gone', async () => {
    const { rows } = await pool.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'tasks'
         AND column_name IN ('client_ip_hash', 'guest_id')`
    );
    assert.deepEqual(rows, []);
  });
});

describe('submit_breakdown_feedback', () => {
  test('scores only the caller’s own row', async () => {
    const alice = await createUser();
    const bob = await createUser();
    await insertTask(alice, `fb-alice-${alice}`);
    await insertTask(bob, `fb-bob-${bob}`);

    const outcome = await as('authenticated', alice, async (client) => {
      const call = (requestId) =>
        client
          .query("SELECT public.submit_breakdown_feedback($1, 'too_large') AS ok", [requestId])
          .then(({ rows }) => rows[0].ok);
      const own = await call(`fb-alice-${alice}`);
      const foreign = await call(`fb-bob-${bob}`);
      const missing = await call('does-not-exist');
      const empty = await call('');
      return { own, foreign, missing, empty };
    });
    assert.deepEqual(outcome, { own: true, foreign: false, missing: false, empty: false });
  });

  test('persists a score when the caller commits', async () => {
    const alice = await createUser();
    await insertTask(alice, `fb-commit-${alice}`);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE authenticated');
      await client.query("SELECT set_config('request.jwt.claim.sub', $1, true)", [alice]);
      await client.query("SELECT public.submit_breakdown_feedback($1, 'wrong_tone')", [
        `fb-commit-${alice}`,
      ]);
      await client.query('COMMIT');
    } finally {
      client.release();
    }

    const { rows } = await pool.query(
      'SELECT feedback_score, feedback_at IS NOT NULL AS stamped FROM public.tasks WHERE request_id = $1',
      [`fb-commit-${alice}`]
    );
    assert.deepEqual(rows[0], { feedback_score: 'wrong_tone', stamped: true });
  });

  test('rejects scores outside the vocabulary', async () => {
    const alice = await createUser();
    await assert.rejects(
      as('authenticated', alice, (client) =>
        client.query("SELECT public.submit_breakdown_feedback('any', 'amazing')")
      ),
      INVALID_PARAMETER
    );
  });

  test('is not callable anonymously', async () => {
    await assert.rejects(
      as('anon', null, (client) =>
        client.query("SELECT public.submit_breakdown_feedback('any', 'helpful')")
      ),
      PERMISSION_DENIED
    );
  });
});

describe('planner sync', () => {
  const upsertProject = (
    client,
    id,
    { title = 'Thesis', clientUpdatedAt, deletedAt = null } = {}
  ) =>
    client.query(
      `INSERT INTO public.planner_projects (id, title, color, client_updated_at, deleted_at)
       VALUES ($1, $2, '#8B5CF6', $3, $4)
       ON CONFLICT (id) DO UPDATE SET
         title = EXCLUDED.title,
         client_updated_at = EXCLUDED.client_updated_at,
         deleted_at = EXCLUDED.deleted_at`,
      [id, title, clientUpdatedAt, deletedAt]
    );

  /** Runs `fn` as the user and commits, so a later block sees the result. */
  async function commitAs(userId, fn) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE authenticated');
      await client.query("SELECT set_config('request.jwt.claim.sub', $1, true)", [userId]);
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  test('a replayed push is the same row, and an older edit never overwrites a newer one', async () => {
    const user = await createUser();
    const id = crypto.randomUUID();

    await commitAs(user, (client) =>
      upsertProject(client, id, { title: 'Newer', clientUpdatedAt: '2026-09-16T12:00:00Z' })
    );
    await commitAs(user, (client) =>
      upsertProject(client, id, { title: 'Older', clientUpdatedAt: '2026-09-16T11:00:00Z' })
    );
    const afterStale = await pool.query('SELECT title FROM public.planner_projects WHERE id = $1', [
      id,
    ]);
    assert.equal(afterStale.rows[0].title, 'Newer');

    await commitAs(user, (client) =>
      upsertProject(client, id, { title: 'Newer', clientUpdatedAt: '2026-09-16T12:00:00Z' })
    );

    const { rows } = await pool.query(
      'SELECT title, count(*) OVER ()::int AS n FROM public.planner_projects WHERE id = $1',
      [id]
    );
    assert.deepEqual(rows, [{ title: 'Newer', n: 1 }]);
  });

  test('a stale push cannot bring back a deleted project', async () => {
    const user = await createUser();
    const id = crypto.randomUUID();
    await commitAs(user, (client) =>
      upsertProject(client, id, { clientUpdatedAt: '2026-09-16T10:00:00Z' })
    );
    await commitAs(user, (client) =>
      upsertProject(client, id, {
        clientUpdatedAt: '2026-09-16T12:00:00Z',
        deletedAt: '2026-09-16T12:00:00Z',
      })
    );
    await commitAs(user, (client) =>
      upsertProject(client, id, { title: 'Offline edit', clientUpdatedAt: '2026-09-16T11:00:00Z' })
    );

    const { rows } = await pool.query(
      'SELECT title, deleted_at IS NOT NULL AS deleted FROM public.planner_projects WHERE id = $1',
      [id]
    );
    assert.deepEqual(rows[0], { title: 'Thesis', deleted: true });
  });

  test('a device clock far in the future cannot lock a row', async () => {
    const user = await createUser();
    const id = crypto.randomUUID();
    await commitAs(user, (client) =>
      upsertProject(client, id, {
        title: 'From the future',
        clientUpdatedAt: '2099-01-01T00:00:00Z',
      })
    );
    await commitAs(user, (client) =>
      upsertProject(client, id, { title: 'Now', clientUpdatedAt: new Date(Date.now() + 120_000) })
    );

    const { rows } = await pool.query('SELECT title FROM public.planner_projects WHERE id = $1', [
      id,
    ]);
    assert.equal(rows[0].title, 'Now');
  });

  test('the pull cursor follows the server clock, whatever the device reports', async () => {
    const user = await createUser();
    const id = crypto.randomUUID();
    await commitAs(user, (client) =>
      upsertProject(client, id, { clientUpdatedAt: '2001-01-01T00:00:00Z' })
    );
    const { rows } = await pool.query(
      "SELECT updated_at > NOW() - INTERVAL '1 minute' AS fresh FROM public.planner_projects WHERE id = $1",
      [id]
    );
    assert.equal(rows[0].fresh, true);
  });

  test('users see only their own projects and tasks', async () => {
    const alice = await createUser();
    const bob = await createUser();
    const project = crypto.randomUUID();
    await commitAs(bob, async (client) => {
      await upsertProject(client, project, { clientUpdatedAt: new Date() });
      await client.query(
        `INSERT INTO public.planner_tasks (id, project_id, title, client_updated_at)
         VALUES ($1, $2, 'Bob task', NOW())`,
        [crypto.randomUUID(), project]
      );
    });

    const visible = await as('authenticated', alice, async (client) => {
      const projects = await client.query('SELECT count(*)::int AS n FROM public.planner_projects');
      const tasks = await client.query('SELECT count(*)::int AS n FROM public.planner_tasks');
      return [projects.rows[0].n, tasks.rows[0].n];
    });
    assert.deepEqual(visible, [0, 0]);
  });

  test('an upsert cannot take over another user’s row', async () => {
    const alice = await createUser();
    const bob = await createUser();
    const id = crypto.randomUUID();
    await commitAs(bob, (client) => upsertProject(client, id, { clientUpdatedAt: new Date() }));

    await assert.rejects(
      as('authenticated', alice, (client) =>
        upsertProject(client, id, { title: 'Hijacked', clientUpdatedAt: '2099-01-01T00:00:00Z' })
      ),
      PERMISSION_DENIED
    );
  });

  test('a task cannot be attached to another user’s project', async () => {
    const alice = await createUser();
    const bob = await createUser();
    const bobsProject = crypto.randomUUID();
    await commitAs(bob, (client) =>
      upsertProject(client, bobsProject, { clientUpdatedAt: new Date() })
    );

    await assert.rejects(
      as('authenticated', alice, (client) =>
        client.query(
          `INSERT INTO public.planner_tasks (id, project_id, title, client_updated_at)
           VALUES ($1, $2, 'Sneaky', NOW())`,
          [crypto.randomUUID(), bobsProject]
        )
      ),
      { code: '23503' }
    );
  });

  test('clients cannot hard-delete, and anonymous callers cannot read', async () => {
    const user = await createUser();
    const id = crypto.randomUUID();
    await commitAs(user, (client) => upsertProject(client, id, { clientUpdatedAt: new Date() }));

    await assert.rejects(
      as('authenticated', user, (client) =>
        client.query('DELETE FROM public.planner_projects WHERE id = $1', [id])
      ),
      PERMISSION_DENIED
    );
    await assert.rejects(
      as('anon', null, (client) => client.query('SELECT * FROM public.planner_tasks')),
      PERMISSION_DENIED
    );
  });

  test('old tombstones are purged together with their tasks; live rows stay', async () => {
    const user = await createUser();
    const gone = crypto.randomUUID();
    const kept = crypto.randomUUID();
    await commitAs(user, async (client) => {
      await upsertProject(client, gone, { clientUpdatedAt: new Date(), deletedAt: new Date() });
      await upsertProject(client, kept, { clientUpdatedAt: new Date() });
      await client.query(
        `INSERT INTO public.planner_tasks (id, project_id, title, client_updated_at)
         VALUES ($1, $2, 'Orphan to be', NOW())`,
        [crypto.randomUUID(), gone]
      );
    });
    await pool.query(
      "UPDATE public.planner_projects SET deleted_at = NOW() - INTERVAL '31 days' WHERE id = $1",
      [gone]
    );

    await as('service_role', null, (client) =>
      client.query('SELECT public.cleanup_planner_tombstones()')
    );
    // `as` rolls back, so purge for real as the owner of the tables.
    await pool.query('SELECT public.cleanup_planner_tombstones()');

    const { rows } = await pool.query(
      `SELECT
         (SELECT count(*) FROM public.planner_projects WHERE id = ANY($1))::int AS projects,
         (SELECT count(*) FROM public.planner_tasks WHERE project_id = $2)::int AS tasks`,
      [[gone, kept], gone]
    );
    assert.deepEqual(rows[0], { projects: 1, tasks: 0 });
  });

  test('account deletion removes the planner', async () => {
    const user = await createUser();
    await commitAs(user, (client) =>
      upsertProject(client, crypto.randomUUID(), { clientUpdatedAt: new Date() })
    );
    await pool.query('DELETE FROM auth.users WHERE id = $1', [user]);
    const { rows } = await pool.query(
      'SELECT count(*)::int AS n FROM public.planner_projects WHERE user_id = $1',
      [user]
    );
    assert.equal(rows[0].n, 0);
  });
});

describe('ops alerting', () => {
  test('the health snapshot counts the windows the alert rules read', async () => {
    const user = await createUser();
    const snapshotBefore = await as('service_role', null, async (client) => {
      const { rows } = await client.query('SELECT public.ops_health_snapshot() AS s');
      return rows[0].s;
    });

    await pool.query(
      `INSERT INTO public.tasks
         (user_id, request_id, input_hash, latency_ms, token_usage, breakdown_source, fallback_reason)
       VALUES
         ($1, 'snap-1', 'h', 3000, 1000, 'model', NULL),
         ($1, 'snap-2', 'h', 15000, 1000, 'fallback', NULL),
         ($1, 'snap-3', 'h', 17000, NULL, NULL, 'AI_DOWN'),
         ($1, 'snap-4', 'h', 100, NULL, NULL, 'CONTENT_FLAGGED')`,
      [user]
    );

    const snapshot = await as('service_role', null, async (client) => {
      const { rows } = await client.query('SELECT public.ops_health_snapshot() AS s');
      return rows[0].s;
    });
    const delta = (key) => snapshot.last_hour[key] - snapshotBefore.last_hour[key];

    // A flagged request is neither good nor bad, so it is not eligible.
    assert.deepEqual(
      { eligible: delta('eligible'), answered: delta('answered') },
      { eligible: 3, answered: 2 }
    );
    assert.equal(delta('from_model'), 1);
    assert.equal(delta('fast'), 1);
    assert.equal(snapshot.spend.tokens_today - snapshotBefore.spend.tokens_today, 2000);
    assert.equal(
      snapshot.budget_28d.failed - snapshotBefore.budget_28d.failed,
      1,
      'only the AI_DOWN request spends error budget'
    );
  });

  test('the health snapshot shows how much of the daily ceiling is used', async () => {
    const read = () =>
      as('service_role', null, async (client) => {
        const { rows } = await client.query('SELECT public.ops_health_snapshot() AS s');
        return rows[0].s.quota;
      });
    await consumeQuotas(['systemDay:all', 100, '1 day'], ['guestSystemDay:all', 100, '1 day']);
    await consumeQuotas(['systemDay:all', 100, '1 day']);
    assert.deepEqual(await read(), { system_used: 2, guests_used: 1 });

    // Yesterday's use says nothing about today.
    await pool.query(
      "UPDATE public.rate_limits SET window_start = NOW() - INTERVAL '2 days' WHERE identifier LIKE '%:all'"
    );
    assert.deepEqual(await read(), { system_used: 0, guests_used: 0 });
  });

  test('neither the snapshot nor the alert state is reachable by clients', async () => {
    const user = await createUser();
    for (const role of ['anon', 'authenticated']) {
      await assert.rejects(
        as(role, user, (client) => client.query('SELECT public.ops_health_snapshot()')),
        PERMISSION_DENIED
      );
      await assert.rejects(
        as(role, user, (client) => client.query('SELECT * FROM public.ops_alert_state')),
        PERMISSION_DENIED
      );
    }
  });
});

// ─── Schema-wide invariants ─────────────────────────────────────────────────────────────────────

describe('schema invariants', () => {
  test('every table in public has row level security enabled', async () => {
    const { rows } = await pool.query(
      `SELECT c.relname FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity`
    );
    assert.deepEqual(rows, []);
  });

  test('every function in public pins its search_path', async () => {
    const { rows } = await pool.query(
      `SELECT p.proname FROM pg_proc p
       JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE n.nspname = 'public'
         AND NOT EXISTS (
           SELECT 1 FROM unnest(coalesce(p.proconfig, '{}')) AS setting
           WHERE setting LIKE 'search_path=%'
         )`
    );
    assert.deepEqual(rows, []);
  });

  test('anon can execute no SECURITY DEFINER function', async () => {
    const { rows } = await pool.query(
      `SELECT p.proname FROM pg_proc p
       JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE n.nspname = 'public' AND p.prosecdef
         AND has_function_privilege('anon', p.oid, 'EXECUTE')`
    );
    assert.deepEqual(rows, []);
  });

  test('retired objects are gone', async () => {
    const { rows } = await pool.query(
      `SELECT to_regclass('public.system_prompts') AS prompts,
              to_regprocedure('public.upsert_translation(text, text, text, text)') AS upsert`
    );
    assert.deepEqual(rows[0], { prompts: null, upsert: null });
  });
});

// ─── Usage events ──────────────────────────────────────────────────────────────────────────────

describe('usage events', () => {
  const event = (name, changes = {}) => ({
    id: crypto.randomUUID(),
    name,
    occurred_at: new Date().toISOString(),
    ...changes,
  });

  /** Records as the user and commits. */
  async function record(userId, events) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE authenticated');
      await client.query("SELECT set_config('request.jwt.claim.sub', $1, true)", [userId]);
      const { rows } = await client.query('SELECT public.record_usage_events($1) AS stored', [
        JSON.stringify(events),
      ]);
      await client.query('COMMIT');
      return rows[0].stored;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }
  const stored = async (userId) =>
    (
      await pool.query(
        'SELECT name, source, occurred_at FROM public.usage_events WHERE user_id = $1 ORDER BY name',
        [userId]
      )
    ).rows;

  test('stores every moment the app reports, for the caller', async () => {
    const user = await createUser();
    const names = [
      'app_opened',
      'first_step_done',
      'first_step_seen',
      'plan_finished',
      'reminder_opened',
      'reminder_set',
      'session_finished',
    ];
    assert.equal(
      await record(
        user,
        names.map((name) => event(name))
      ),
      names.length
    );
    assert.deepEqual(
      (await stored(user)).map(({ name }) => name),
      names
    );
  });

  test('a batch sent again changes nothing', async () => {
    const user = await createUser();
    const batch = [event('app_opened'), event('first_step_seen', { source: 'example' })];
    assert.equal(await record(user, batch), 2);
    assert.equal(await record(user, batch), 0);
    assert.equal((await stored(user)).length, 2);
  });

  test('someone cannot write for another person, whatever the batch says', async () => {
    const alice = await createUser();
    const bob = await createUser();
    await record(alice, [event('app_opened', { user_id: bob })]);
    assert.equal((await stored(alice)).length, 1);
    assert.equal((await stored(bob)).length, 0);
  });

  test('nothing about the task can get in', async () => {
    const user = await createUser();
    const count = await record(user, [
      event('call the clinic about my results'),
      event('first_step_seen', { source: 'call the clinic', title: 'call the clinic' }),
    ]);
    assert.equal(count, 1);
    const [row] = await stored(user);
    assert.deepEqual([row.name, row.source], ['first_step_seen', null]);
  });

  test('a clock that runs ahead is brought back, and what is long past is left out', async () => {
    const user = await createUser();
    const days = (count) => new Date(Date.now() + count * 86_400_000).toISOString();
    assert.equal(
      await record(user, [
        event('app_opened', { occurred_at: days(400) }),
        event('first_step_seen', { occurred_at: days(-31) }),
      ]),
      1
    );
    const [row] = await stored(user);
    assert.ok(row.occurred_at.getTime() <= Date.now() + 60_000);
  });

  test('refuses anything that is not a small batch', async () => {
    const user = await createUser();
    for (const bad of [[], {}, Array.from({ length: 51 }, () => event('app_opened'))]) {
      await assert.rejects(record(user, bad), INVALID_PARAMETER);
    }
  });

  test('an account stops growing at the ceiling', async () => {
    const user = await createUser();
    await pool.query(
      `INSERT INTO public.usage_events (user_id, id, name, occurred_at)
       SELECT $1, gen_random_uuid(), 'app_opened', NOW() FROM generate_series(1, 5000)`,
      [user]
    );
    assert.equal(await record(user, [event('app_opened')]), 0);
  });

  test('clients can neither read the table nor write past the function', async () => {
    const user = await createUser();
    for (const role of ['anon', 'authenticated']) {
      await assert.rejects(
        as(role, user, (client) => client.query('SELECT * FROM public.usage_events')),
        PERMISSION_DENIED
      );
      await assert.rejects(
        as(role, user, (client) => client.query('SELECT public.cleanup_usage_events()')),
        PERMISSION_DENIED
      );
    }
    await assert.rejects(
      as('anon', null, (client) => client.query("SELECT public.record_usage_events('[]')")),
      PERMISSION_DENIED
    );
  });

  test('goes with the account, and after 90 days', async () => {
    const leaving = await createUser();
    const staying = await createUser();
    await record(leaving, [event('app_opened')]);
    await pool.query(
      `INSERT INTO public.usage_events (user_id, id, name, occurred_at) VALUES
         ($1, gen_random_uuid(), 'app_opened', NOW() - INTERVAL '91 days'),
         ($1, gen_random_uuid(), 'first_step_seen', NOW() - INTERVAL '89 days')`,
      [staying]
    );
    await pool.query('DELETE FROM auth.users WHERE id = $1', [leaving]);
    assert.equal((await stored(leaving)).length, 0);
    await as('service_role', null, async (client) => {
      await client.query('SELECT public.cleanup_usage_events()');
      const { rows } = await client.query(
        'SELECT name FROM public.usage_events WHERE user_id = $1',
        [staying]
      );
      assert.deepEqual(rows, [{ name: 'first_step_seen' }]);
    });
  });
});

// ─── Operations ─────────────────────────────────────────────────────────────────────────────────

describe('operational queries', () => {
  test('every query in the telemetry playbook runs against the current schema', async () => {
    const sql = await readFile(new URL('docs/ops/telemetry-queries.sql', REPO_DIR), 'utf8');
    const user = await createUser();
    await pool.query(
      `INSERT INTO public.tasks (
         user_id, request_id, input_hash, latency_ms, ai_latency_ms, token_usage,
         prompt_token_usage, completion_token_usage, cached_token_usage, ai_model,
         prompt_version, breakdown_source, finish_reason, response_language, language_match,
         validation_issues, feedback_score
       ) VALUES
         ($1, 'ops-1', 'h', 4200, 3900, 1500, 1200, 300, 0, 'gpt-4o-mini', 'v-test', 'model',
          'stop', 'en', true, NULL, 'helpful'),
         ($1, 'ops-2', 'h', 9100, 8800, 2900, 2400, 500, 1024, 'gpt-4o-mini', 'v-test', 'repaired',
          'stop', 'tr', true, '["steps.0.difficulty: the first step must be easy"]', 'too_large')`,
      [user]
    );
    await pool.query(
      `INSERT INTO public.tasks (user_id, request_id, input_hash, latency_ms, fallback_reason,
         ai_model, prompt_version)
       VALUES ($1, 'ops-3', 'h', 17000, 'AI_DOWN', 'gpt-4o-mini', 'v-test')`,
      [user]
    );

    await as('service_role', null, async (client) => {
      const results = await client.query(sql);
      assert.ok(Array.isArray(results) && results.length >= 5, 'expected several result sets');
      const versionReport = results[0].rows.find((row) => row.prompt_version === 'v-test');
      assert.equal(Number(versionReport.requests), 3);
    });
  });

  test('activation, starters and return are counted per person', async () => {
    const [quick, late] = [await createUser(), await createUser()];
    // A Wednesday, five to six weeks ago, so both arrive in the same week whatever today is.
    const day = "date_trunc('week', NOW()) - INTERVAL '40 days' + INTERVAL '1 hour'";
    await pool.query('DELETE FROM public.usage_events');
    await pool.query(
      `INSERT INTO public.usage_events (user_id, id, name, source, occurred_at) VALUES
         ($1, gen_random_uuid(), 'app_opened', NULL, ${day}),
         ($1, gen_random_uuid(), 'first_step_seen', 'example', ${day} + INTERVAL '20 seconds'),
         ($1, gen_random_uuid(), 'first_step_done', 'example', ${day} + INTERVAL '2 minutes'),
         ($1, gen_random_uuid(), 'app_opened', NULL, ${day} + INTERVAL '7 days'),
         ($2, gen_random_uuid(), 'app_opened', NULL, ${day}),
         ($2, gen_random_uuid(), 'first_step_done', 'plan', ${day} + INTERVAL '3 days')`,
      [quick, late]
    );
    const sql = await readFile(new URL('docs/ops/telemetry-queries.sql', REPO_DIR), 'utf8');
    await as('service_role', null, async (client) => {
      const [activation, starters, returned] = (await client.query(sql)).slice(-3);
      assert.equal(activation.rows.length, 1);
      assert.equal(Number(activation.rows[0].activation_rate), 0.5);
      assert.equal(Number(activation.rows[0].median_seconds_to_first_step), 20);
      const total = (key) => starters.rows.reduce((sum, row) => sum + Number(row[key]), 0);
      assert.deepEqual([total('people_who_started'), total('with_a_plan_of_their_own')], [2, 1]);
      assert.equal(Number(returned.rows[0].day_7_rate), 0.5);
      assert.equal(Number(returned.rows[0].day_30_rate), 0);
    });
  });
});
