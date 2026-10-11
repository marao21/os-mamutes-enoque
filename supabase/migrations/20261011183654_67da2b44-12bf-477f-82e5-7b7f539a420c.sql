CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE TABLE IF NOT EXISTS public.keepalive (
  id integer PRIMARY KEY DEFAULT 1,
  value integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.keepalive TO service_role;
ALTER TABLE public.keepalive ENABLE ROW LEVEL SECURITY;

SELECT cron.schedule(
  'keepalive-diario',
  '0 9 * * *',
  $$
  DELETE FROM public.keepalive WHERE id = 1;
  INSERT INTO public.keepalive (id, value) VALUES (1, (floor(random() * 1000000))::int);
  $$
);