CREATE TABLE public.courier_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  api_key text NOT NULL,
  secret_key text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.courier_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.courier_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.courier_settings TO service_role;
COMMENT ON TABLE public.courier_settings IS 'Server-only courier credentials; no client policies on purpose.';
CREATE EXTENSION IF NOT EXISTS pg_cron;