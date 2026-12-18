-- ============================================================
-- Velmora: jednorazowa zmiana nicka (nazwy gracza)
-- Uruchom w SQL Editor. Można uruchamiać ponownie.
--
-- Gracz może zmienić nick RAZ (kolumna username_changed_at pamięta, że już to zrobił).
-- Stare wiadomości na czacie/forum zostają z dawnym nickiem (to historia),
-- a ranking, profil, wiadomości prywatne i logowanie używają już nowego.
--
-- Przywrócenie jednej zmiany wybranemu graczowi (np. gdy wybrał literówkę):
--   update public.player_profiles set username_changed_at = null where lower(username) = lower('NickGracza');
-- ============================================================

alter table public.player_profiles add column if not exists username_changed_at timestamptz;

create or replace function public.idler_change_username(p_new text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_new text := btrim(coalesce(p_new, ''));
  v_profile public.player_profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'Zaloguj się, aby zmienić nick.';
  end if;

  select * into v_profile from public.player_profiles where id = v_uid for update;
  if not found then
    raise exception 'Nie znaleziono profilu gracza.';
  end if;

  if v_profile.username_changed_at is not null then
    raise exception 'Nick można zmienić tylko raz.';
  end if;

  if char_length(v_new) < 3 or char_length(v_new) > 20 or v_new !~ '^[A-Za-z0-9_-]+( [A-Za-z0-9_-]+)*$' then
    raise exception 'Nazwa gracza: 3–20 znaków, litery bez polskich znaków, cyfry, _ i -, pojedyncze spacje w środku.';
  end if;

  if v_new = v_profile.username then
    raise exception 'To już jest Twój nick.';
  end if;

  -- Zmiana samej wielkości liter własnego nicka jest dozwolona; cudzy nick nie.
  if exists (
    select 1 from public.player_profiles
    where lower(username) = lower(v_new) and id <> v_uid
  ) then
    raise exception 'Ten nick jest już zajęty.';
  end if;

  update public.player_profiles
  set username = v_new, username_changed_at = now()
  where id = v_uid;

  -- Metadane konta (używane przy logowaniu jako zapasowa nazwa).
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('username', v_new)
  where id = v_uid;
end;
$$;

revoke all on function public.idler_change_username(text) from public, anon;
grant execute on function public.idler_change_username(text) to authenticated;
