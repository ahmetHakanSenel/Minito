-- Whether Minito helps people start: a handful of named moments, and nothing about what they do.
--
-- A row says that a moment happened, never what the task was or how long a session took. There is
-- no free-text column to put such a thing in, and names outside the list below are not stored.

CREATE TABLE IF NOT EXISTS public.usage_events (
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  -- Made on the phone, so a batch that is sent twice is stored once.
  id UUID NOT NULL,
  name TEXT NOT NULL CHECK (name ~ '^[a-z_]{1,40}$'),
  -- Where the steps came from, for the moments that have steps.
  source TEXT CHECK (source IN ('plan', 'ready_made', 'example')),
  occurred_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (user_id, id)
);

-- Reports and the retention job both go by time.
CREATE INDEX IF NOT EXISTS usage_events_occurred_at_idx ON public.usage_events (occurred_at);

ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.usage_events FROM PUBLIC, anon, authenticated;

-- The only way in. It writes for the caller and nobody else, and answers with how many were new.
--
-- What it does not know it skips rather than refuses: an app newer than this function must not
-- have its whole batch turned away over one unfamiliar name.
CREATE OR REPLACE FUNCTION public.record_usage_events(p_events JSONB)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  -- Far above what a person can reach in the 90 days a row is kept, and low enough that an account
  -- cannot be used to fill the database. Two batches at once may pass it by one batch, which is
  -- not worth a lock.
  c_max_rows CONSTANT INTEGER := 5000;
  v_user UUID := (SELECT auth.uid());
  v_stored INTEGER;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501';
  END IF;

  IF p_events IS NULL
    OR jsonb_typeof(p_events) <> 'array'
    OR jsonb_array_length(p_events) NOT BETWEEN 1 AND 50
  THEN
    RAISE EXCEPTION 'expected 1 to 50 events' USING ERRCODE = '22023';
  END IF;

  IF (SELECT count(*) FROM public.usage_events AS u WHERE u.user_id = v_user) >= c_max_rows THEN
    RETURN 0;
  END IF;

  INSERT INTO public.usage_events (user_id, id, name, source, occurred_at)
  SELECT
    v_user,
    e.id,
    e.name,
    CASE WHEN e.source IN ('plan', 'ready_made', 'example') THEN e.source END,
    -- A phone whose clock runs ahead must not write into the future.
    LEAST(e.occurred_at, NOW())
  FROM jsonb_to_recordset(p_events)
    AS e (id UUID, name TEXT, source TEXT, occurred_at TIMESTAMPTZ)
  WHERE e.id IS NOT NULL
    AND e.name IN (
      'app_opened',
      'first_step_seen',
      'first_step_done',
      'plan_finished',
      'session_finished',
      'reminder_set',
      'reminder_opened'
    )
    AND e.occurred_at > NOW() - INTERVAL '30 days'
  ON CONFLICT (user_id, id) DO NOTHING;

  GET DIAGNOSTICS v_stored = ROW_COUNT;
  RETURN v_stored;
END;
$$;

REVOKE ALL ON FUNCTION public.record_usage_events(JSONB) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.record_usage_events(JSONB) TO authenticated;

-- 90 days, like the request log: enough to see who came back after a month.
CREATE OR REPLACE FUNCTION public.cleanup_usage_events()
RETURNS INTEGER
LANGUAGE sql
SET search_path = ''
AS $$
  WITH deleted AS (
    DELETE FROM public.usage_events
    WHERE occurred_at < NOW() - INTERVAL '90 days'
    RETURNING 1
  )
  SELECT count(*)::INTEGER FROM deleted;
$$;

REVOKE ALL ON FUNCTION public.cleanup_usage_events() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.cleanup_usage_events() TO service_role;

-- With pg_cron enabled:
-- SELECT cron.schedule('cleanup-usage-events', '50 3 * * *', 'SELECT public.cleanup_usage_events();');
