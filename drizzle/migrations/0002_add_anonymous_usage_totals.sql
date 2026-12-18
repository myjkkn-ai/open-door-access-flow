CREATE TABLE public.public_usage_daily (
  usage_date date PRIMARY KEY DEFAULT CURRENT_DATE,
  visits bigint NOT NULL DEFAULT 0,
  page_views bigint NOT NULL DEFAULT 0
);

ALTER TABLE public.public_usage_daily ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.public_usage_daily TO service_role;

CREATE FUNCTION public.record_public_page_view(p_new_visit boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  INSERT INTO public.public_usage_daily AS daily (usage_date, visits, page_views)
  VALUES (CURRENT_DATE, CASE WHEN p_new_visit THEN 1 ELSE 0 END, 1)
  ON CONFLICT (usage_date) DO UPDATE
    SET visits = daily.visits + EXCLUDED.visits,
        page_views = daily.page_views + EXCLUDED.page_views;
END;
$$;

REVOKE ALL ON FUNCTION public.record_public_page_view(boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_public_page_view(boolean) TO anon, authenticated;

CREATE FUNCTION public.get_public_usage_summary()
RETURNS TABLE (visits bigint, page_views bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT
    COALESCE(SUM(daily.visits), 0)::bigint AS visits,
    COALESCE(SUM(daily.page_views), 0)::bigint AS page_views
  FROM public.public_usage_daily AS daily
  WHERE daily.usage_date >= CURRENT_DATE - 29;
$$;

REVOKE ALL ON FUNCTION public.get_public_usage_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_usage_summary() TO anon, authenticated;