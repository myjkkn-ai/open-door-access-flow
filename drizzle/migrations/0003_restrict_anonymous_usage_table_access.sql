REVOKE ALL ON TABLE public.public_usage_daily FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.public_usage_daily TO service_role;