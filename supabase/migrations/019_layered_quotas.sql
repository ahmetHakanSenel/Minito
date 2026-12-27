-- Layered quotas and guest accounts.
--
-- One request now has to fit several budgets at once: the account's, the device's, the network's
-- and the whole system's. Checking them one call at a time spends the first even when the last
-- refuses, so a crowded network would eat a person's daily allowance and give nothing back.
-- This function takes them together: either every budget has room and each is charged one unit,
-- or none is charged.
--
-- check_and_consume_quota (014) stays: the deployed break-task still calls it until the new
-- version is live (expand → deploy → contract).

-- p_identifiers, p_limits and p_windows are parallel arrays, one entry per budget.
--
-- Returns one row. When refused, `blocked_by` is the budget that stays closed the longest, since
-- that is the one that decides when trying again makes sense.
CREATE OR REPLACE FUNCTION public.consume_quotas(
  p_identifiers TEXT[],
  p_limits INTEGER[],
  p_windows INTERVAL[]
)
RETURNS TABLE (granted BOOLEAN, blocked_by TEXT, retry_after_seconds INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_size INTEGER := COALESCE(cardinality(p_identifiers), 0);
  v_bucket RECORD;
  v_count INTEGER;
  v_start TIMESTAMPTZ;
  v_wait INTEGER;
  v_blocked_by TEXT;
  v_retry_after INTEGER := 0;
BEGIN
  IF v_size NOT BETWEEN 1 AND 10
    OR cardinality(p_limits) IS DISTINCT FROM v_size
    OR cardinality(p_windows) IS DISTINCT FROM v_size
  THEN
    RAISE EXCEPTION 'expected 1 to 10 budgets, each with a limit and a window'
      USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM unnest(p_identifiers, p_limits, p_windows) AS b (identifier, max_requests, time_window)
    WHERE b.identifier IS NULL
      OR char_length(b.identifier) NOT BETWEEN 1 AND 128
      OR b.max_requests IS NULL
      OR b.max_requests NOT BETWEEN 1 AND 1000000
      OR b.time_window IS NULL
      OR b.time_window <= INTERVAL '0'
  ) THEN
    RAISE EXCEPTION 'invalid budget' USING ERRCODE = '22023';
  END IF;

  IF (SELECT count(DISTINCT u.identifier) FROM unnest(p_identifiers) AS u (identifier)) <> v_size THEN
    RAISE EXCEPTION 'a budget may appear only once' USING ERRCODE = '22023';
  END IF;

  -- Two requests can share some budgets and not others. Every call locks its rows in the same
  -- order, so they queue behind each other and never deadlock.
  FOR v_bucket IN
    SELECT b.identifier, b.max_requests, b.time_window
    FROM unnest(p_identifiers, p_limits, p_windows) AS b (identifier, max_requests, time_window)
    ORDER BY b.identifier COLLATE "C"
  LOOP
    -- Creates the counter, restarts an expired one, or leaves it as it is. Each case locks the
    -- row until the transaction ends, so nothing can be charged between this check and the
    -- charge below.
    INSERT INTO public.rate_limits AS rl (identifier, request_count, window_start)
    VALUES (v_bucket.identifier, 0, NOW())
    ON CONFLICT (identifier) DO UPDATE
    SET
      request_count = CASE
        WHEN rl.window_start <= NOW() - v_bucket.time_window THEN 0
        ELSE rl.request_count
      END,
      window_start = CASE
        WHEN rl.window_start <= NOW() - v_bucket.time_window THEN NOW()
        ELSE rl.window_start
      END
    RETURNING rl.request_count, rl.window_start INTO v_count, v_start;

    IF v_count >= v_bucket.max_requests THEN
      v_wait := GREATEST(
        1,
        CEIL(EXTRACT(EPOCH FROM (v_start + v_bucket.time_window - NOW())))::INTEGER
      );
      IF v_wait > v_retry_after THEN
        v_retry_after := v_wait;
        v_blocked_by := v_bucket.identifier;
      END IF;
    END IF;
  END LOOP;

  IF v_blocked_by IS NOT NULL THEN
    RETURN QUERY SELECT FALSE, v_blocked_by, v_retry_after;
    RETURN;
  END IF;

  UPDATE public.rate_limits AS rl
  SET request_count = rl.request_count + 1
  WHERE rl.identifier = ANY (p_identifiers);

  RETURN QUERY SELECT TRUE, NULL::TEXT, 0;
END;
$$;

-- As with 014: the caller names the budgets, so a client that could call this could spend
-- someone else's.
REVOKE ALL ON FUNCTION public.consume_quotas(TEXT[], INTEGER[], INTERVAL[])
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.consume_quotas(TEXT[], INTEGER[], INTERVAL[]) TO service_role;

-- Gives a unit back when a request was charged and then produced nothing. With five plans a day, an
-- hour of provider trouble would otherwise cost a guest the whole day and leave them with no plan.
CREATE OR REPLACE FUNCTION public.refund_quotas(p_identifiers TEXT[])
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- The same lock order as consume_quotas, so the two cannot deadlock.
  PERFORM 1
  FROM public.rate_limits AS rl
  WHERE rl.identifier = ANY (p_identifiers)
  ORDER BY rl.identifier COLLATE "C"
  FOR UPDATE;

  -- Never below zero: the window may have restarted since the charge.
  UPDATE public.rate_limits AS rl
  SET request_count = rl.request_count - 1
  WHERE rl.identifier = ANY (p_identifiers)
    AND rl.request_count > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.refund_quotas(TEXT[]) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.refund_quotas(TEXT[]) TO service_role;

-- A refused request leaves no row in `tasks`, so when the system-wide ceiling is reached every
-- other number in the health snapshot stays green while nobody gets a plan. The snapshot of 017,
-- plus how much of that ceiling is used.
CREATE OR REPLACE FUNCTION public.ops_health_snapshot()
RETURNS JSONB
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  WITH last_hour AS (
    SELECT
      count(*) AS eligible,
      count(*) FILTER (WHERE breakdown_source IS NOT NULL) AS answered,
      count(*) FILTER (WHERE breakdown_source IN ('model', 'repaired')) AS from_model,
      count(*) FILTER (WHERE breakdown_source IS NOT NULL AND latency_ms <= 12000) AS fast
    FROM public.tasks
    WHERE created_at >= NOW() - INTERVAL '1 hour'
      AND fallback_reason IS DISTINCT FROM 'CONTENT_FLAGGED'
  ),
  budget AS (
    SELECT
      count(*) AS eligible,
      count(*) FILTER (WHERE breakdown_source IS NULL) AS failed
    FROM public.tasks
    WHERE created_at >= NOW() - INTERVAL '28 days'
      AND fallback_reason IS DISTINCT FROM 'CONTENT_FLAGGED'
  ),
  spend AS (
    SELECT
      coalesce(sum(token_usage) FILTER (WHERE created_at >= date_trunc('day', NOW())), 0)
        AS tokens_today,
      coalesce(sum(token_usage) FILTER (WHERE created_at < date_trunc('day', NOW())), 0) / 7.0
        AS tokens_daily_average
    FROM public.tasks
    WHERE created_at >= date_trunc('day', NOW()) - INTERVAL '7 days'
  ),
  quota AS (
    SELECT
      coalesce(max(request_count) FILTER (WHERE identifier = 'systemDay:all'), 0) AS system_used,
      coalesce(max(request_count) FILTER (WHERE identifier = 'guestSystemDay:all'), 0)
        AS guests_used
    FROM public.rate_limits
    WHERE identifier IN ('systemDay:all', 'guestSystemDay:all')
      AND window_start > NOW() - INTERVAL '1 day'
  )
  SELECT jsonb_build_object(
    'generated_at', NOW(),
    'last_hour', jsonb_build_object(
      'eligible', last_hour.eligible,
      'answered', last_hour.answered,
      'from_model', last_hour.from_model,
      'fast', last_hour.fast
    ),
    'budget_28d', jsonb_build_object('eligible', budget.eligible, 'failed', budget.failed),
    'spend', jsonb_build_object(
      'tokens_today', spend.tokens_today,
      'tokens_daily_average', round(spend.tokens_daily_average)
    ),
    'quota', jsonb_build_object('system_used', quota.system_used, 'guests_used', quota.guests_used)
  )
  FROM last_hour, budget, spend, quota;
$$;

REVOKE ALL ON FUNCTION public.ops_health_snapshot() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.ops_health_snapshot() TO service_role;

-- ─── Guest accounts ─────────────────────────────────────────────────────────────────────────────

-- A guest who uninstalls the app can never sign back in, so their account and plans are personal
-- data nobody can reach any more. Supabase does not remove such accounts itself.
--
-- Age alone is not enough to go by: someone may use the app as a guest for a year. A guest is
-- stale only when no session of theirs was refreshed in the period, and the app refreshes its
-- session whenever it is used. Everything they own goes with them through the foreign keys.
CREATE OR REPLACE FUNCTION public.cleanup_stale_guests(p_idle_for INTERVAL DEFAULT INTERVAL '90 days')
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  -- A slip in a scheduled job must not be able to delete people who are using the app.
  IF p_idle_for IS NULL OR p_idle_for < INTERVAL '30 days' THEN
    RAISE EXCEPTION 'refusing to treat guests idle for % as stale', p_idle_for
      USING ERRCODE = '22023';
  END IF;

  DELETE FROM auth.users AS u
  WHERE u.is_anonymous IS TRUE
    AND u.created_at < NOW() - p_idle_for
    AND NOT EXISTS (
      SELECT 1
      FROM auth.sessions AS s
      WHERE s.user_id = u.id
        AND GREATEST(s.created_at, s.updated_at, s.refreshed_at AT TIME ZONE 'UTC')
          >= NOW() - p_idle_for
    );

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_stale_guests(INTERVAL) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.cleanup_stale_guests(INTERVAL) TO service_role;

-- With pg_cron enabled:
-- SELECT cron.schedule('cleanup-stale-guests', '30 3 * * *', 'SELECT public.cleanup_stale_guests();');
