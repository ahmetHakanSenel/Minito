# Runbook

How Minito's backend is expected to behave, how to tell when it does not, and what to do about
it. The queries referenced as **Q1–Q10** live in [`ops/telemetry-queries.sql`](./ops/telemetry-queries.sql)
and run in the Supabase SQL editor. CI runs every one of them against the current schema, so they
stay valid as the schema changes.

## The request path, and where it can fail

```
app ──► break-task ──► JWT check ──► quota ──► moderation ──► model (≤ 2 calls) ──► reply
                                       │           │                │                │
                                    Postgres   OpenAI mod.     OpenAI / Gemini   telemetry row
                                                                                 (after reply)
```

| Dependency | If it fails | What the user sees |
| ---------- | ----------- | ------------------ |
| Supabase Auth | `503`, logged as `auth_unavailable`. Only a token Auth actually rejects gets `401` | Offline steps; nobody is signed out |
| Postgres (quota) | Quota check fails open, logged as `quota_check_failed` | Nothing |
| Postgres (telemetry) | Row retried 3 times, then `telemetry_lost` | Nothing |
| OpenAI moderation | Fails open after 3 s, logged as `moderation_skipped` | Nothing |
| Model provider | `503 AI_DOWN` after the 17 s budget | Offline steps and a quiet notice |
| The model's output | One repair, then a deterministic plan | A generic but usable plan |

The client waits at most 20 s. The server's 17 s budget, including one repair, leaves room to
answer within that limit.

## Service level objectives

Measured from the `tasks` table over a rolling 28 days. A flagged request is a correct refusal,
so it counts neither as good nor as bad.

| SLI | Definition | SLO | Query |
| --- | ---------- | --- | ----- |
| Availability | Requests answered with a plan ÷ eligible requests | 99% | Q2, Q3 |
| Latency | Answered requests with `latency_ms` ≤ 12 000 ÷ answered requests | 95% | Q2 |
| Model response rate | Plans from the model (`model` or `repaired`) ÷ answered requests | 97% | Q1, Q2 |

How the targets were chosen:

- **Availability, 99%.** The app degrades to offline steps, so an outage costs the quality of
  the plan, not the function. A tighter target would mostly measure the model provider's own SLA.
- **Latency, 12 s.** The offline evaluation measured p95 model time at 4.0 s for one call. 12 s
  leaves room for a retry, but not for a repair round-trip on top of a slow first call. That case
  is rare, and the 17 s budget still ends it inside the client's limit.
- **Model response rate, 97%.** This counts where a plan came from, not how good it was: a
  fallback plan is a worse plan, but a model plan is not automatically a good one. Plan quality is
  measured separately and offline. The evaluation measured 100% first-try validity on 20 tasks,
  and a sample that small cannot support a tighter claim.

**Error budget.** At 99% availability, 1 in 100 requests may fail over 28 days. Q3 shows how much
of that budget remains. When it runs out, stop prompt and model experiments until it recovers:
those are the changes most likely to spend it.

## Signals

Every server log line is one JSON object with `level` and `event`. `break-task` lines also carry
`prompt_version`, and the handler's lines carry `request_id` (issued by the server) and
`client_request_id` (the app's tracing id). Search the Edge Function logs by `event`.

| Event | Level | Meaning | Action |
| ----- | ----- | ------- | ------ |
| `break_task.completed` | info / warn | A plan was returned, or, when `stuck_reason` is set, smaller steps for one step. `warn` when `source` is `repaired` or `fallback` | Watch the warn ratio (Q1) |
| `break_task.ai_attempt_failed` | warn | One provider call failed or timed out | Expected occasionally. A burst means the playbook [Provider outage](#provider-outage) |
| `break_task.ai_budget_exhausted` | warn | No time left for another attempt | Same as above |
| `break_task.ai_down` | warn | The provider never answered; the user got `503` | [Provider outage](#provider-outage) |
| `break_task.rate_limited` | warn; error for `system` | A budget refused a request. `scope` is `account`, `device`, `network` or `system`; `limit` names it. `refusedCheckHour` and `refusedCheckNetworkHour` mean that a request already refused was not moderated either | [Quota pressure](#quota-pressure) |
| `break_task.quota_check_failed` | error | The quota check errored and the request was allowed | [Quota check failing](#quota-check-failing) |
| `break_task.quota_refund_failed` | warn | A request produced no plan, and the person's allowance could not be given back | None, unless it repeats: then check the database |
| `break_task.moderation_skipped` | warn | Moderation did not run (`reason`: `timeout`, `http_429`, ...) | [Moderation degraded](#moderation-degraded) |
| `break_task.moderation_unconfigured` | error | No moderation key, and unmoderated serving is not allowed | Set `OPENAI_API_KEY` |
| `break_task.provider_unconfigured` | error | `AI_PROVIDER` names no provider with a key | Fix the secrets |
| `break_task.running_unmoderated` | warn | Logged once per isolate when there is no moderation key and `ALLOW_UNMODERATED=true` | Confirm this is intended |
| `break_task.auth_unavailable` | error | Supabase Auth could not verify a token; the user got `503`, not `401` | Check Auth health in the dashboard |
| `break_task.misconfigured` | error | A required secret is missing; every request gets `500` | Set the secret named in `error` |
| `break_task.content_flagged` | info | Moderation flagged the input | None; the app shows its support screen |
| `break_task.telemetry_retry` / `telemetry_lost` | warn / error | The telemetry row could not be written | [Telemetry gaps](#telemetry-gaps) |
| `break_task.unhandled_error` | error | A bug. The user got a generic `500` | Reproduce from `error`, add a handler test |
| `ops_alerts.evaluated` | info / warn | One alert run; `firing` lists the rules, `notified` what was sent | None |
| `ops_alerts.delivery_disabled` | info | Rules were evaluated, but no webhook is configured | None, unless delivery is wanted |
| `ops_alerts.failed` | error | The snapshot, the state or the webhook failed; the next run retries | Check `error` |

### Alerts

The `ops-alerts` function evaluates these rules against `ops_health_snapshot()`. The thresholds
live in [`rules.ts`](../supabase/functions/ops-alerts/rules.ts), and Deno tests pin them down.

| Rule | Fires when | Minimum sample | Severity |
| ---- | ---------- | -------------- | -------- |
| `availability` | Under 95% of requests answered with a plan, last hour | 20 requests | Page |
| `model_response_rate` | Under 90% of plans came from the model, last hour | 20 plans | Ticket |
| `latency` | Under 90% of plans arrived within 12 s, last hour | 20 plans | Ticket |
| `error_budget` | More failures than the 99% SLO allows, last 28 days | 100 requests | Ticket; freeze prompt and model changes |
| `spend` | Today's tokens exceed 3 × the 7-day daily average | 50 000 tokens | Ticket |
| `system_quota` | 80% of the daily system budget, or of the guests' share of it, is used | None | Page |
| `provider_access` | OpenAI refuses the key, billing stopped it, or the model is not available | None | Page |

`provider_access` asks OpenAI directly on every run, without generating anything, because the other
rules need traffic. In October 2026 the key expired and nobody noticed for ten weeks.

The minimum samples keep a quiet hour from paging anyone: at three requests, one failure reads
as 67% availability.

A rule notifies a person three times: when it starts firing, every 6 hours while it keeps firing,
and when it resolves. The state lives in `ops_alert_state`, and it is saved only after the message
was delivered. If delivery fails, the next run tries again.

Log-based conditions are not covered by `ops-alerts`. Watch for them in the log explorer:

- Any `misconfigured`, `provider_unconfigured` or `moderation_unconfigured` event (page).
- More than 10 `quota_check_failed` events in 10 minutes (page: spend is unguarded).

### Alert delivery

Delivery is **off by default**: without `ALERT_WEBHOOK_URL` the function only evaluates the rules
and logs `ops_alerts.delivery_disabled`. To switch it on:

1. Create a webhook (a Discord channel webhook, or a Slack incoming webhook) and set the secrets:

   ```bash
   npx supabase secrets set OPS_ALERTS_SECRET="$(openssl rand -hex 32)"
   npx supabase secrets set ALERT_WEBHOOK_URL=https://discord.com/api/webhooks/...
   npx supabase secrets set ALERT_WEBHOOK_FORMAT=discord   # or slack
   npx supabase functions deploy ops-alerts --no-verify-jwt
   ```

   `--no-verify-jwt` is correct here: the caller is a scheduler, and the function checks
   `OPS_ALERTS_SECRET` itself, in constant time.

2. Schedule it every 15 minutes with `pg_cron` and `pg_net`, keeping the URL and the secret in
   Vault:

   ```sql
   SELECT vault.create_secret('https://<project-ref>.supabase.co/functions/v1/ops-alerts', 'ops_alerts_url');
   SELECT vault.create_secret('<OPS_ALERTS_SECRET>', 'ops_alerts_secret');

   SELECT cron.schedule('ops-alerts', '*/15 * * * *', $$
     SELECT net.http_post(
       url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'ops_alerts_url'),
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'ops_alerts_secret')
       ),
       body := '{}'::jsonb
     );
   $$);
   ```

To switch delivery off again, unset `ALERT_WEBHOOK_URL`. The schedule can stay in place.

## Playbooks

### Provider outage

**Symptoms:** `ai_down` and `ai_attempt_failed` rise, and Q2 `available` drops.

1. Check the provider's status page. Look at `error` in `ai_attempt_failed`: `TimeoutError` means
   the provider is slow, `OpenAI API error: 5xx` means it is down, `401` means the key is wrong or
   has expired, `404` means the model was retired, and `429` means a limit or the credit ran out.
   A rejection that will not pass on its own is logged with `rejected: true`, at error level.
2. Leave `AI_PROVIDER` on `openai`. The code can switch to Gemini by secret, but the consent text,
   the privacy policy and the store forms name OpenAI only, so the switch would send what people
   write to a company they did not agree to. Before it can be used, all of them have to name
   Google, and people who already said yes have to be asked again.
3. If the cause is a `429`, raise the account's limit. The retry policy deliberately does not
   retry a `429`.

Users keep getting offline steps throughout, so this costs the quality of the plans, not the
function of the app.

### Model response rate falls after a prompt or model change

**Symptoms:** Q1 shows `repair_rate` or `fallback_rate` rising for the newest `prompt_version`,
or `helpful_rate` falling in Q7.

1. Q4 names the contract rule that breaks most often. `truncated` > 0 in Q1 means the output
   ceiling (`MAX_OUTPUT_TOKENS`) is too low for the new prompt.
2. Roll back by redeploying the previous commit of `break-task`. `PROMPT_VERSION` separates
   the two versions in every query.
3. Before trying again, reproduce the failure offline: `npm run eval:ai`, then compare the new
   result file with the committed baseline in `docs/eval/results/`.

### Quota pressure

**Symptoms:** `rate_limited` rises.

Every limit is defined in `RATE_LIMITS` (`supabase/functions/break-task/quota.ts`). Q6 repeats them
and shows how many counters are full.

| `scope` | What the user sees | What it means |
| ------- | ------------------ | ------------- |
| `account`, `device` | A dialog that says when plans open again and offers ready-made steps | Normal use of the allowance |
| `network` | Offline steps | One address sent a great deal. If `guestDeviceDay` is flat, it is inventing devices |
| `system` | Offline steps, **for everyone** | The daily ceiling on the bill was reached. Act today |

- **`system` is reached.** Compare with Q1. If real use has grown, raise `systemDay` and
  `guestSystemDay` and deploy. If it is abuse, turn off anonymous sign-ins in the Supabase dashboard
  (Authentication → Providers): the app stops offering guest access without a new release, and
  account holders are not affected.
- **Real users are refused.** Raise the limit that Q6 names and deploy.
- **To lift one counter now,** delete its row. An account's is keyed by user id:
  `DELETE FROM public.rate_limits WHERE identifier = 'accountDay:<uuid>';`

### Quota check failing

**Symptoms:** `quota_check_failed`.

The quota fails open, so while this lasts, spend is limited only by the provider account's own
limit.

1. Check database health in the Supabase dashboard. `error` holds the PostgREST code:
   `PGRST202` means `consume_quotas` is missing, so migration 019 was not applied.
2. If the outage continues, set a hard monthly spend limit on the provider account. That limit is
   the backstop for exactly this case.

### Moderation degraded

**Symptoms:** `moderation_skipped`.

Moderation fails open by design: for someone who is stuck, a slow safety service must not block
the app. `reason: timeout` in bulk means the moderation endpoint is slow; `http_401` means the key
was revoked. Rotate the key (see [Secrets](#secrets)) or wait out the provider incident. If
unmoderated serving must not continue, remove `OPENAI_API_KEY`: the function then answers
`503 MOD_DOWN` and the app falls back to offline steps.

### Telemetry gaps

**Symptoms:** `telemetry_lost`, or Q2 counts well below the request volume in the function logs.

Telemetry never blocks a reply, so gaps have no user impact. They do skew the SLIs, because a lost
row is neither good nor bad. The insert is idempotent (`request_id` is unique), so retries cannot
double-count. Sustained loss points at database health; see the dashboard.

## Deploying

**Functions** deploy with `npx supabase functions deploy <name>`. To roll back, check out the
previous commit and deploy again.

**Migrations** only go forward. Before a migration that drops data (015 is one), take a backup or
note the point-in-time-recovery timestamp.

**Do not run `supabase db push` on the live project** while `supabase migration list --linked` shows
an empty remote column. Earlier migrations were applied by hand, so the CLI believes none was, and
would run all of them again. Apply a single file instead, inside `BEGIN; … COMMIT;`, with
`npx supabase db query --linked -f <file>`.

`ops-alerts` has its own secret instead of a JWT, so it must always be deployed with
`--no-verify-jwt`.

A migration that removes something the running function still uses must ship in three steps:

1. **Expand.** Apply a migration that only adds (014 adds the quota table and function).
2. **Deploy** the function that uses the new objects and stops using the old ones.
3. **Contract.** Apply the migration that removes the old objects (015 drops the old columns).

**Guest access** goes live in this order, and each step is safe to stop at:

1. Apply migration 019. The running function does not use it yet.
2. Deploy `break-task`, then `ops-alerts`. Until then guests would be held to the account limits,
   and nobody would be told that the daily ceiling is near.
3. Schedule `cleanup-stale-guests` (below).
4. Turn on anonymous sign-ins (Authentication → Providers), and CAPTCHA protection with it. Email
   sign-up is open to scripts in the same way, so the limits only bound the damage without it.
5. Look at the anonymous sign-in rate limit (Authentication → Rate Limits). It starts at 30 an hour
   per address, which a busy mobile network can reach.

The app reads the setting from Auth, so the guest button appears by itself after step 4.

**Usage events** go live in this order:

1. Apply migration 020.
2. Schedule `cleanup-usage-events` (below).
3. Deploy `export-user-data`. Before step 1 it would read a table that does not exist, and every
   export would fail.

After a deploy:

- An anonymous probe returns `401`. A `503` means the function is deployed but misconfigured,
  and its body names the reason:

  ```bash
  curl -i -X POST "https://<project-ref>.supabase.co/functions/v1/break-task" \
    -H "apikey: <anon-key>" -H "Authorization: Bearer <anon-key>" -d '{}'
  ```

- One real breakdown appears in Q1 under the expected `prompt_version` and `ai_model`.
- No `misconfigured` event appears in the logs.

## Scheduled jobs

These are part of deploying, not an extra. Every retention claim this project makes — telemetry
gone after 90 days, an IP held only as long as its quota window, a deleted row purged after 30 days
— is carried out by one of them. A deployment without them keeps that data indefinitely, and
nothing else will notice: the rest of the system works the same either way.

Retention and cleanup are plain SQL functions, scheduled with `pg_cron`:

```sql
SELECT cron.schedule('cleanup-old-tasks', '0 3 * * *', 'SELECT public.cleanup_old_tasks();');
SELECT cron.schedule('cleanup-rate-limits', '17 * * * *', 'SELECT public.cleanup_rate_limits();');
SELECT cron.schedule('cleanup-planner-tombstones', '40 3 * * *', 'SELECT public.cleanup_planner_tombstones();');
SELECT cron.schedule('cleanup-stale-guests', '30 3 * * *', 'SELECT public.cleanup_stale_guests();');
SELECT cron.schedule('cleanup-usage-events', '50 3 * * *', 'SELECT public.cleanup_usage_events();');
```

To confirm they are in place, and running:

```sql
SELECT jobname, schedule, active FROM cron.job ORDER BY jobname;

SELECT j.jobname, d.status, d.start_time
FROM cron.job_run_details d JOIN cron.job j USING (jobid)
ORDER BY d.start_time DESC
LIMIT 10;
```

`cleanup_planner_tombstones` purges after 30 days by default, and the app's sync engine relies on
that number (`TOMBSTONE_RETENTION_MS` in `src/features/planner/syncEngine.ts`). A test fails if
the two drift apart; change them together.

## Secrets

| Secret | Required | Purpose |
| ------ | -------- | ------- |
| `HMAC_SECRET` | Yes | Key for every stored hash; the function refuses to start without it |
| `OPENAI_API_KEY` | Unless `ALLOW_UNMODERATED=true` | Plan generation with OpenAI, and moderation whichever provider writes the plan |
| `AI_PROVIDER`, `OPENAI_MODEL`, `OPENAI_REASONING_EFFORT`, `GEMINI_API_KEY`, `GEMINI_MODEL` | No | Provider and model selection. Effort is `none` (default), `low`, `medium` or `high` |
| `ALLOW_UNMODERATED` | No | `true` serves requests without moderation; otherwise a deployment without an OpenAI key answers `503 MOD_DOWN` |
| `OPS_ALERTS_SECRET`, `ALERT_WEBHOOK_URL`, `ALERT_WEBHOOK_FORMAT` | No | [Alert delivery](#alert-delivery) |

Rotation:

| Secret | How to rotate | Side effects |
| ------ | ------------- | ------------ |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` | Create a new key, `supabase secrets set`, redeploy, revoke the old key | None |
| `HMAC_SECRET` | `supabase secrets set`, redeploy | Hashes of older rows no longer match new ones, so dedup and per-IP counters restart. Nothing else reads them |
| Service role key | Roll it in the dashboard; the platform re-injects it | None for the functions |

### Password reset e-mail

The app asks for a code from the e-mail, not for a link, and hides the feature until
`EXPO_PUBLIC_PASSWORD_RESET_ENABLED=true` is set in the build. Set it only after all of this:

1. Custom SMTP is configured. The built-in sender is limited to two messages an hour and only
   delivers to members of the project's team.
2. The **Reset password** template shows `{{ .Token }}` and no link. The default template only has
   a link, which this app cannot open.
3. The code expires within an hour or less, and the per-address send limit is on.
4. One reset has been done on a phone with a real mailbox: ask for a code, mistype it once, choose
   a new password, and check that a second signed-in phone is signed out.

### Crisis lines

`src/safety/crisisLines.ts` holds one support line per region. Each was read on the organisation's
own website on 26 December 2026: [988 (US)](https://988lifeline.org/),
[9-8-8 (Canada)](https://988.ca/),
[Samaritans (UK and Ireland)](https://www.samaritans.org/how-we-can-help/contact-samaritan/),
[Lifeline (Australia)](https://www.lifeline.org.au/) and [1737 (New Zealand)](https://1737.org.nz/).
Read them again before each store release and before adding a country. Find A Helpline is not
linked: its terms do not allow references from a commercial app without permission.

### Planner sync problems

Planner sync runs on the device, so it leaves no server logs. Its guarantees are covered by tests
instead (`src/features/planner/__tests__`, and the planner block of `database.test.mjs`):

- **A report of lost edits.** Edits stay in the device's pending queue until the server confirms
  them. A row the server rejects (a constraint) stays on that device only, and the app logs
  `Planner sync: the server rejected …`.
- **A report of a deleted project coming back.** The server skips any write older than the
  stored row, so an offline device cannot resurrect a newer tombstone. A device that stays offline
  for longer than the tombstone retention (30 days, `cleanup_planner_tombstones()`) recreates the
  row it edited. That is the intended failure: recreating a row is safer than losing an edit.

## Data requests

- **Access and portability:** The app's privacy screen calls `export-user-data`. The export
  contains the account, the saved breakdowns and the AI request log.
- **Erasure:** `delete-user` deletes the auth user, and every owned row cascades with it. Quota
  counters are kept on purpose: they are keyed by id, hold no content, and expire within a day
  once the cleanup job runs.
- **Retention:** Once scheduled (see [Scheduled jobs](#scheduled-jobs)):
  - `cleanup_old_tasks()` deletes request telemetry older than 90 days.
  - `cleanup_planner_tombstones()` purges planner deletions after 30 days.
  - `cleanup_stale_guests()` deletes guest accounts, with all their data, after 90 days without use.
- **Planner:** It is part of the export. Deleting the account removes the server copy through the
  cascade, and the app removes the device copy.
