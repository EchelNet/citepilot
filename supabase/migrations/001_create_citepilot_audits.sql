-- CitePilot persists only audit history in the shared Formatly project.
-- Formatly owns public.profiles, public.subscriptions, and public.subscription_plans.
CREATE TABLE IF NOT EXISTS public.citepilot_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_name varchar(255) NOT NULL DEFAULT 'Untitled Document',
  citation_style varchar(50) NOT NULL DEFAULT 'apa7',
  audit_mode varchar(50) NOT NULL DEFAULT 'full',
  word_count integer NOT NULL DEFAULT 0,
  citation_count integer NOT NULL DEFAULT 0,
  reference_count integer NOT NULL DEFAULT 0,
  score integer NOT NULL DEFAULT 100,
  results jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_citepilot_audits_user_created
  ON public.citepilot_audits (user_id, created_at DESC);

ALTER TABLE public.citepilot_audits ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.citepilot_audits TO authenticated;

DROP POLICY IF EXISTS "CitePilot users can read own audits" ON public.citepilot_audits;
CREATE POLICY "CitePilot users can read own audits" ON public.citepilot_audits
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "CitePilot users can create own audits" ON public.citepilot_audits;
CREATE POLICY "CitePilot users can create own audits" ON public.citepilot_audits
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "CitePilot users can delete own audits" ON public.citepilot_audits;
CREATE POLICY "CitePilot users can delete own audits" ON public.citepilot_audits
  FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.citepilot_rate_limit_counters (
  bucket_key text NOT NULL,
  window_start timestamptz NOT NULL,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket_key, window_start)
);

CREATE INDEX IF NOT EXISTS idx_citepilot_rate_limit_window
  ON public.citepilot_rate_limit_counters (window_start);
ALTER TABLE public.citepilot_rate_limit_counters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.citepilot_rate_limit_counters FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.citepilot_consume_rate_limit(
  p_key text, p_limit integer, p_window_seconds integer
)
RETURNS TABLE (allowed boolean, remaining integer, reset_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_window_start timestamptz;
  v_count integer;
BEGIN
  IF p_limit IS NULL OR p_limit <= 0 OR p_window_seconds IS NULL OR p_window_seconds <= 0 THEN
    RAISE EXCEPTION 'Rate limit and window must be positive';
  END IF;
  v_window_start := to_timestamp(
    floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds
  );
  INSERT INTO public.citepilot_rate_limit_counters (bucket_key, window_start, count)
  VALUES (p_key, v_window_start, 1)
  ON CONFLICT (bucket_key, window_start)
  DO UPDATE SET count = public.citepilot_rate_limit_counters.count + 1
  RETURNING count INTO v_count;
  RETURN QUERY SELECT v_count <= p_limit, GREATEST(p_limit - v_count, 0),
    v_window_start + make_interval(secs => p_window_seconds);
END;
$$;
REVOKE ALL ON FUNCTION public.citepilot_consume_rate_limit(text, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.citepilot_consume_rate_limit(text, integer, integer)
  TO service_role;
