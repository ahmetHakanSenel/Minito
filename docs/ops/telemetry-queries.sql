-- Telemetry playbook: the queries behind docs/RUNBOOK.md.
--
-- Run them as the service role (SQL editor, or psql with the service connection string). Every
-- query is exercised against the real schema by supabase/tests/database.test.mjs, so a
-- migration cannot silently break one.
--
-- SLI definitions used throughout (see the SLO table in the runbook):
--   eligible  = recorded requests, minus CONTENT_FLAGGED (a correct refusal, not a failure)
--   answered  = eligible requests that returned a plan (breakdown_source is set)
--   available = answered / eligible
--   model_rate = (model + repaired) / answered: the share of plans that were not the fallback.
--                It says where a plan came from, not how good it was.
--   fast      = answered with latency_ms <= 12000 / answered

-- 1. Prompt and model scorecard, last 7 days. The first thing to read after a prompt change.
SELECT
  prompt_version,
  ai_model,
  count(*) AS requests,
  round(avg((breakdown_source = 'model')::int) FILTER (WHERE breakdown_source IS NOT NULL), 3)
    AS first_try_rate,
  round(avg((breakdown_source = 'repaired')::int) FILTER (WHERE breakdown_source IS NOT NULL), 3)
    AS repair_rate,
  round(avg((breakdown_source = 'fallback')::int) FILTER (WHERE breakdown_source IS NOT NULL), 3)
    AS fallback_rate,
  round(avg((fallback_reason = 'AI_DOWN')::int), 3) AS ai_down_rate,
  percentile_cont(0.5) WITHIN GROUP (ORDER BY latency_ms)
    FILTER (WHERE breakdown_source IS NOT NULL) AS p50_latency_ms,
  percentile_cont(0.95) WITHIN GROUP (ORDER BY latency_ms)
    FILTER (WHERE breakdown_source IS NOT NULL) AS p95_latency_ms,
  percentile_cont(0.95) WITHIN GROUP (ORDER BY ai_latency_ms)
    FILTER (WHERE breakdown_source IS NOT NULL) AS p95_ai_latency_ms,
  round(avg(token_usage)) AS avg_tokens,
  count(*) FILTER (WHERE finish_reason IN ('length', 'MAX_TOKENS')) AS truncated,
  round(avg((NOT language_match)::int) FILTER (WHERE language_match IS NOT NULL), 3)
    AS language_mismatch_rate,
  count(feedback_score) AS feedback_count,
  round(avg((feedback_score = 'helpful')::int) FILTER (WHERE feedback_score IS NOT NULL), 3)
    AS helpful_rate
FROM public.tasks
WHERE created_at >= NOW() - INTERVAL '7 days'
  AND fallback_reason IS DISTINCT FROM 'CONTENT_FLAGGED'
GROUP BY prompt_version, ai_model
ORDER BY prompt_version DESC NULLS LAST, requests DESC;

-- 2. Hourly SLIs, last 48 hours. A dip in `available` is an outage; a dip in `model_rate` with
--    `available` intact is a prompt or model regression.
SELECT
  date_trunc('hour', created_at) AS hour,
  count(*) AS eligible,
  round(avg((breakdown_source IS NOT NULL)::int), 4) AS available,
  round(
    avg((breakdown_source IN ('model', 'repaired'))::int) FILTER (WHERE breakdown_source IS NOT NULL),
    4
  ) AS model_rate,
  round(avg((latency_ms <= 12000)::int) FILTER (WHERE breakdown_source IS NOT NULL), 4) AS fast
FROM public.tasks
WHERE created_at >= NOW() - INTERVAL '48 hours'
  AND fallback_reason IS DISTINCT FROM 'CONTENT_FLAGGED'
GROUP BY 1
ORDER BY 1 DESC;

-- 3. Error budget, rolling 28 days, against the availability SLO of 99%.
--    budget_remaining < 0 means the SLO is already missed for this window.
WITH window_stats AS (
  SELECT
    count(*) AS eligible,
    count(*) FILTER (WHERE breakdown_source IS NULL) AS failed
  FROM public.tasks
  WHERE created_at >= NOW() - INTERVAL '28 days'
    AND fallback_reason IS DISTINCT FROM 'CONTENT_FLAGGED'
)
SELECT
  eligible,
  failed,
  round(1 - failed::numeric / NULLIF(eligible, 0), 4) AS availability,
  floor(eligible * 0.01) AS budget_requests,
  floor(eligible * 0.01) - failed AS budget_remaining
FROM window_stats;

-- 4. Which contract rule breaks most, per prompt version, last 7 days. Fix the prompt for the
--    top line first.
SELECT
  prompt_version,
  regexp_replace(issue, '^steps\.\d+\.', 'steps.N.') AS issue,
  count(*) AS occurrences
FROM public.tasks,
  LATERAL jsonb_array_elements_text(validation_issues) AS issue
WHERE created_at >= NOW() - INTERVAL '7 days'
  AND validation_issues IS NOT NULL
GROUP BY 1, 2
ORDER BY occurrences DESC
LIMIT 20;

-- 5. Estimated spend per day and model, last 30 days. Prices are USD per million tokens;
--    check them against the provider's price list before trusting the number.
WITH prices (ai_model, input_per_mtok, cached_input_per_mtok, output_per_mtok) AS (
  VALUES
    ('gpt-6-luna', 0.10, 0.01, 0.50),
    ('gpt-4o-mini', 0.15, 0.075, 0.60),
    ('gemini-2.0-flash', 0.10, 0.025, 0.40)
)
SELECT
  date_trunc('day', t.created_at)::date AS day,
  t.ai_model,
  count(*) AS requests,
  sum(t.token_usage) AS tokens,
  round(
    sum(
      (coalesce(t.prompt_token_usage, 0) - coalesce(t.cached_token_usage, 0)) * p.input_per_mtok
      + coalesce(t.cached_token_usage, 0) * p.cached_input_per_mtok
      + coalesce(t.completion_token_usage, 0) * p.output_per_mtok
    ) / 1000000,
    4
  ) AS estimated_usd
FROM public.tasks AS t
LEFT JOIN prices AS p USING (ai_model)
WHERE t.created_at >= NOW() - INTERVAL '30 days'
  AND t.token_usage IS NOT NULL
GROUP BY 1, 2
ORDER BY 1 DESC, 2;

-- 6. Quota pressure right now: how many identifiers are at their limit in the current window.
--    The limits repeat RATE_LIMITS in supabase/functions/break-task/quota.ts.
--    Many `guestNetworkHour` rows at the limit while `guestDeviceDay` is flat means one address is
--    inventing devices. `systemDay` at its limit means nobody is getting plans.
WITH limits (scope, max_requests, time_window) AS (
  VALUES
    ('accountHour', 20, INTERVAL '1 hour'),
    ('accountDay', 30, INTERVAL '1 day'),
    ('guestDay', 5, INTERVAL '1 day'),
    ('deviceDay', 60, INTERVAL '1 day'),
    ('guestDeviceDay', 5, INTERVAL '1 day'),
    ('unstickDay', 40, INTERVAL '1 day'),
    ('guestUnstickDay', 15, INTERVAL '1 day'),
    ('unstickDeviceDay', 80, INTERVAL '1 day'),
    ('guestUnstickDeviceDay', 15, INTERVAL '1 day'),
    ('networkHour', 300, INTERVAL '1 hour'),
    ('guestNetworkHour', 120, INTERVAL '1 hour'),
    ('networkDay', 1000, INTERVAL '1 day'),
    ('guestNetworkDay', 500, INTERVAL '1 day'),
    ('unknownDeviceNetworkHour', 10, INTERVAL '1 hour'),
    ('refusedCheckHour', 20, INTERVAL '1 hour'),
    ('refusedCheckNetworkHour', 200, INTERVAL '1 hour'),
    ('systemDay', 10000, INTERVAL '1 day'),
    ('guestSystemDay', 5000, INTERVAL '1 day')
)
SELECT
  l.scope,
  l.max_requests,
  count(*) AS active_windows,
  max(r.request_count) AS highest_count,
  count(*) FILTER (WHERE r.request_count >= l.max_requests) AS at_limit
FROM public.rate_limits AS r
JOIN limits AS l ON l.scope = split_part(r.identifier, ':', 1)
WHERE r.window_start > NOW() - l.time_window
GROUP BY l.scope, l.max_requests
ORDER BY at_limit DESC, l.scope;

-- 7. Feedback mix per prompt version, last 30 days: what "not helpful" means in practice.
SELECT
  prompt_version,
  feedback_score,
  count(*) AS votes,
  round(count(*)::numeric / sum(count(*)) OVER (PARTITION BY prompt_version), 3) AS share
FROM public.tasks
WHERE created_at >= NOW() - INTERVAL '30 days'
  AND feedback_score IS NOT NULL
GROUP BY 1, 2
ORDER BY 1 DESC, votes DESC;

-- 8. Activation, per week of arrival: of the people who opened the app for the first time, how
--    many finished a first step within a day, and how long it took them to see one.
--    People who switched usage reports off are in none of the queries below.
WITH arrivals AS (
  SELECT user_id, min(occurred_at) AS arrived_at
  FROM public.usage_events
  GROUP BY user_id
),
firsts AS (
  SELECT
    a.user_id,
    a.arrived_at,
    min(u.occurred_at) FILTER (WHERE u.name = 'first_step_seen') AS first_seen_at,
    min(u.occurred_at) FILTER (WHERE u.name = 'first_step_done') AS first_step_at
  FROM arrivals AS a
  JOIN public.usage_events AS u USING (user_id)
  GROUP BY a.user_id, a.arrived_at
)
SELECT
  date_trunc('week', arrived_at) AS week,
  count(*) AS people,
  round(count(*) FILTER (WHERE first_step_at < arrived_at + INTERVAL '1 day')::numeric / count(*), 3)
    AS activation_rate,
  percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM first_seen_at - arrived_at))
    AS median_seconds_to_first_step
FROM firsts
WHERE arrived_at < NOW() - INTERVAL '1 day'
GROUP BY 1
ORDER BY 1 DESC;

-- 9. North star: people who finished the first step of at least one plan, per week.
SELECT
  date_trunc('week', occurred_at) AS week,
  count(DISTINCT user_id) AS people_who_started,
  count(DISTINCT user_id) FILTER (WHERE source = 'plan') AS with_a_plan_of_their_own
FROM public.usage_events
WHERE name = 'first_step_done'
GROUP BY 1
ORDER BY 1 DESC;

-- 10. Return, per week of arrival: opened the app on day 7 (6 to 8) and on day 30 (27 to 33).
--     A rate is empty until everyone who arrived that week has had the chance.
WITH arrivals AS (
  SELECT user_id, min(occurred_at) AS arrived_at
  FROM public.usage_events
  GROUP BY user_id
),
returns AS (
  SELECT
    a.user_id,
    a.arrived_at,
    bool_or(u.occurred_at BETWEEN a.arrived_at + INTERVAL '6 days' AND a.arrived_at + INTERVAL '8 days')
      AS day_7,
    bool_or(u.occurred_at BETWEEN a.arrived_at + INTERVAL '27 days' AND a.arrived_at + INTERVAL '33 days')
      AS day_30
  FROM arrivals AS a
  JOIN public.usage_events AS u ON u.user_id = a.user_id AND u.name = 'app_opened'
  GROUP BY a.user_id, a.arrived_at
)
SELECT
  date_trunc('week', arrived_at) AS week,
  count(*) AS people,
  CASE WHEN max(arrived_at) < NOW() - INTERVAL '8 days' THEN round(avg(day_7::int), 3) END
    AS day_7_rate,
  CASE WHEN max(arrived_at) < NOW() - INTERVAL '33 days' THEN round(avg(day_30::int), 3) END
    AS day_30_rate
FROM returns
GROUP BY 1
ORDER BY 1 DESC;
