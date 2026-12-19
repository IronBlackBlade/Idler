-- Velmora 0.5.106: diagnostyka i bezpieczne ponawianie powiadomień push.
-- Uruchom jednorazowo w Supabase SQL Editor przed wdrożeniem idler-push.

ALTER TABLE public.push_queue
  ADD COLUMN IF NOT EXISTS attempt_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_attempt_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_error text;

CREATE INDEX IF NOT EXISTS push_queue_due_idx
  ON public.push_queue (fire_at);

-- Funkcja idler_push_set już dopuszcza kind='test' w aktualnym push.sql.
-- Ten skrypt nie zmienia subskrypcji, preferencji ani harmonogramu pg_cron.
