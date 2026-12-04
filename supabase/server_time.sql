-- ============================================================
-- Idler: wspólny czas dla wszystkich graczy (serwer czasu)
-- Uruchom: SQL Editor → New query → wklej → Run.
-- Skrypt można uruchomić ponownie bez szkody.
-- ============================================================

-- Zwraca aktualny czas serwera w milisekundach od 1970 (UTC).
-- Gra używa go jako wspólnego wzorca czasu: reset zadań dziennych,
-- kupiec wędrowny i liczenie czasu nieobecności (offline).
-- Funkcja nie czyta żadnych danych, więc może ją wołać także gość (anon).
create or replace function public.idler_server_time()
returns bigint
language sql
stable
set search_path = public
as $$
  select floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
$$;

revoke all on function public.idler_server_time() from public;
grant execute on function public.idler_server_time() to anon, authenticated;
