-- ============================================================
-- Velmora: powiadomienia push (Supabase)
-- Uruchom w SQL Editor (najlepiej PO dm.sql, żeby od razu działały powiadomienia o wiadomościach).
-- Można uruchamiać ponownie.
--
-- Jak to działa:
--  * gra zapisuje subskrypcję przeglądarki (push_subscriptions) i zaplanowane powiadomienia (push_queue),
--  * co minutę funkcja idler-push (Edge Function) wysyła zaległe powiadomienia i usuwa je z kolejki,
--  * nowa wiadomość prywatna sama trafia do kolejki (trigger na dm_messages).
-- Gracz widzi i zmienia tylko swoje dane (RPC idler_push_*); tabele nie są dostępne bezpośrednio.
-- ============================================================

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.push_queue (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tag text not null,
  kind text not null,
  title text not null check (char_length(title) between 1 and 80),
  body text not null default '' check (char_length(body) <= 200),
  fire_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (user_id, tag)
);

create index if not exists push_queue_fire_idx on public.push_queue (fire_at);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
alter table public.push_queue enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
revoke all on public.push_queue from anon, authenticated;

-- ---------- RPC dla gry ----------
create or replace function public.idler_push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_prefs jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Zaloguj się, aby włączyć powiadomienia.';
  end if;
  if coalesce(p_endpoint, '') = '' or coalesce(p_p256dh, '') = '' or coalesce(p_auth, '') = '' then
    raise exception 'Niepełna subskrypcja.';
  end if;

  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth, prefs, updated_at)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth, coalesce(p_prefs, '{}'::jsonb), now())
  on conflict (endpoint) do update
    set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth,
        prefs = excluded.prefs, updated_at = now();

  -- Maksymalnie 5 urządzeń na konto (najstarsze znikają).
  delete from public.push_subscriptions
  where user_id = auth.uid()
    and endpoint not in (
      select endpoint from public.push_subscriptions
      where user_id = auth.uid() order by updated_at desc limit 5
    );
end;
$$;

create or replace function public.idler_push_unsubscribe(p_endpoint text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;

-- Ustawia (lub podmienia) zaplanowane powiadomienie o danym znaczniku, np. "alchemy".
create or replace function public.idler_push_set(p_tag text, p_kind text, p_title text, p_body text, p_fire_at timestamptz)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  if p_kind not in ('production', 'tavern', 'test') then
    raise exception 'Nieznany rodzaj powiadomienia.';
  end if;
  if p_fire_at > now() + interval '30 days' then
    return;
  end if;

  insert into public.push_queue (user_id, tag, kind, title, body, fire_at)
  values (auth.uid(), left(p_tag, 40), p_kind, left(p_title, 80), left(coalesce(p_body, ''), 200), p_fire_at)
  on conflict (user_id, tag) do update
    set kind = excluded.kind, title = excluded.title, body = excluded.body, fire_at = excluded.fire_at;
end;
$$;

create or replace function public.idler_push_clear(p_tag text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.push_queue where user_id = auth.uid() and tag = p_tag;
$$;

create or replace function public.idler_push_set_prefs(p_endpoint text, p_prefs jsonb)
returns void
language sql
security definer
set search_path = public
as $$
  update public.push_subscriptions set prefs = coalesce(p_prefs, '{}'::jsonb), updated_at = now()
  where endpoint = p_endpoint and user_id = auth.uid();
$$;

grant execute on function public.idler_push_subscribe(text, text, text, jsonb) to authenticated;
grant execute on function public.idler_push_unsubscribe(text) to authenticated;
grant execute on function public.idler_push_set(text, text, text, text, timestamptz) to authenticated;
grant execute on function public.idler_push_clear(text) to authenticated;
grant execute on function public.idler_push_set_prefs(text, jsonb) to authenticated;

-- ---------- Wiadomości prywatne -> powiadomienie ----------
create or replace function public.idler_push_on_dm()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.push_subscriptions
    where user_id = new.to_user and coalesce(prefs ->> 'dm', 'false') = 'true'
  ) then
    insert into public.push_queue (user_id, tag, kind, title, body, fire_at)
    values (new.to_user, 'dm:' || new.id, 'dm', left('Wiadomość od ' || new.from_name, 80), left(new.body, 120), now())
    on conflict (user_id, tag) do nothing;
  end if;
  return new;
end;
$$;

do $$
begin
  if to_regclass('public.dm_messages') is not null then
    drop trigger if exists idler_push_on_dm on public.dm_messages;
    create trigger idler_push_on_dm
      after insert on public.dm_messages
      for each row execute function public.idler_push_on_dm();
  end if;
end $$;
