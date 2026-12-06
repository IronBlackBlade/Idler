-- ============================================================
-- Idler: ranking aktywności (kopalnia, zielarstwo, łowienie, gotowanie, wytwarzanie, alchemia)
-- Uruchom: SQL Editor → New query → wklej → Run.
-- Skrypt można uruchomić ponownie bez szkody. Wymaga wcześniejszego
-- anticheat_ranking.sql i avatars.sql (jest w _wszystko.sql po nich).
--
-- Poziomy aktywności wyciąga z zapisu w chmurze wyzwalacz na cloud_saves,
-- więc funkcja idler_submit_save zostaje bez zmian.
-- ============================================================

create table if not exists public.player_activity_stats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  mining_level integer not null default 1,
  mining_exp numeric not null default 0,
  herbalism_level integer not null default 1,
  herbalism_exp numeric not null default 0,
  fishing_level integer not null default 1,
  fishing_exp numeric not null default 0,
  cooking_level integer not null default 1,
  cooking_exp numeric not null default 0,
  crafting_level integer not null default 1,
  crafting_exp numeric not null default 0,
  alchemy_level integer not null default 1,
  alchemy_exp numeric not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.player_activity_stats enable row level security;

drop policy if exists "Własne statystyki aktywności: odczyt" on public.player_activity_stats;
create policy "Własne statystyki aktywności: odczyt"
  on public.player_activity_stats for select
  using (auth.uid() = user_id);

-- Bezpieczny odczyt liczby z JSON-a (poziom 1..1000, EXP >= 0).
create or replace function public.idler_activity_level(p jsonb, p_key text)
returns integer
language sql
immutable
set search_path = public
as $$
  select case
    when jsonb_typeof(p -> p_key -> 'level') = 'number'
      then least(greatest(floor((p -> p_key ->> 'level')::numeric), 1), 1000)::integer
    else 1
  end;
$$;

create or replace function public.idler_activity_exp(p jsonb, p_key text)
returns numeric
language sql
immutable
set search_path = public
as $$
  select case
    when jsonb_typeof(p -> p_key -> 'exp') = 'number'
      then greatest((p -> p_key ->> 'exp')::numeric, 0)
    else 0
  end;
$$;

create or replace function public.idler_sync_activity_stats(p_user uuid, p_save text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player jsonb;
begin
  v_player := (p_save::jsonb) -> 'player';

  if v_player is null or jsonb_typeof(v_player) <> 'object' then
    return;
  end if;

  insert into public.player_activity_stats as a (
    user_id,
    mining_level, mining_exp, herbalism_level, herbalism_exp,
    fishing_level, fishing_exp, cooking_level, cooking_exp,
    crafting_level, crafting_exp, alchemy_level, alchemy_exp, updated_at
  ) values (
    p_user,
    public.idler_activity_level(v_player, 'mining'), public.idler_activity_exp(v_player, 'mining'),
    public.idler_activity_level(v_player, 'herbalism'), public.idler_activity_exp(v_player, 'herbalism'),
    public.idler_activity_level(v_player, 'fishing'), public.idler_activity_exp(v_player, 'fishing'),
    public.idler_activity_level(v_player, 'cooking'), public.idler_activity_exp(v_player, 'cooking'),
    public.idler_activity_level(v_player, 'crafting'), public.idler_activity_exp(v_player, 'crafting'),
    public.idler_activity_level(v_player, 'alchemy'), public.idler_activity_exp(v_player, 'alchemy'),
    now()
  )
  on conflict (user_id) do update set
    mining_level = excluded.mining_level, mining_exp = excluded.mining_exp,
    herbalism_level = excluded.herbalism_level, herbalism_exp = excluded.herbalism_exp,
    fishing_level = excluded.fishing_level, fishing_exp = excluded.fishing_exp,
    cooking_level = excluded.cooking_level, cooking_exp = excluded.cooking_exp,
    crafting_level = excluded.crafting_level, crafting_exp = excluded.crafting_exp,
    alchemy_level = excluded.alchemy_level, alchemy_exp = excluded.alchemy_exp,
    updated_at = now();
end;
$$;

revoke all on function public.idler_sync_activity_stats(uuid, text) from public, anon, authenticated;

-- Wyzwalacz nigdy nie może zablokować zapisu gry: błąd parsowania jest ignorowany.
create or replace function public.idler_cloud_saves_activity_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    perform public.idler_sync_activity_stats(new.user_id, new.save_data);
  exception when others then
    null;
  end;

  return new;
end;
$$;

drop trigger if exists cloud_saves_activity_stats on public.cloud_saves;
create trigger cloud_saves_activity_stats
  after insert or update of save_data on public.cloud_saves
  for each row execute function public.idler_cloud_saves_activity_trigger();

-- Uzupełnienie dla zapisów, które już są w chmurze.
do $$
declare
  r record;
begin
  for r in select user_id, save_data from public.cloud_saves loop
    begin
      perform public.idler_sync_activity_stats(r.user_id, r.save_data);
    exception when others then
      null;
    end;
  end loop;
end;
$$;

-- ---------- Ranking: nowe wskaźniki ----------
-- 'level', 'bosses', 'kills' oraz 'mining', 'herbalism', 'fishing', 'cooking', 'crafting', 'alchemy'.
-- Przy remisie decyduje EXP aktywności, potem EXP bohatera.

drop function if exists public.idler_get_ranking(text, integer);

create or replace function public.idler_get_ranking(p_metric text, p_limit integer default 50)
returns table (rank bigint, username text, value numeric, level integer, is_me boolean, avatar_id text)
language sql
security definer
stable
set search_path = public
as $$
  select ranked.rank, ranked.username, ranked.value, ranked.level, ranked.is_me, ranked.avatar_id
  from (
    select
      row_number() over (order by m.v desc, m.t desc, s.total_exp desc, s.updated_at asc) as rank,
      coalesce(p.username, 'gracz') as username,
      m.v as value,
      s.level as level,
      (s.user_id = auth.uid()) as is_me,
      p.avatar_id as avatar_id
    from public.player_stats s
    left join public.player_profiles p on p.id = s.user_id
    left join public.player_activity_stats a on a.user_id = s.user_id
    cross join lateral (
      select
        case p_metric
          when 'level' then s.level::numeric
          when 'bosses' then s.boss_kills::numeric
          when 'kills' then s.total_kills::numeric
          when 'mining' then a.mining_level::numeric
          when 'herbalism' then a.herbalism_level::numeric
          when 'fishing' then a.fishing_level::numeric
          when 'cooking' then a.cooking_level::numeric
          when 'crafting' then a.crafting_level::numeric
          when 'alchemy' then a.alchemy_level::numeric
        end as v,
        case p_metric
          when 'mining' then a.mining_exp
          when 'herbalism' then a.herbalism_exp
          when 'fishing' then a.fishing_exp
          when 'cooking' then a.cooking_exp
          when 'crafting' then a.crafting_exp
          when 'alchemy' then a.alchemy_exp
          else 0
        end as t
    ) m
    where not s.flagged and m.v is not null and auth.uid() is not null
  ) ranked
  order by ranked.rank
  limit least(greatest(p_limit, 1), 100);
$$;

create or replace function public.idler_my_rank(p_metric text)
returns table (rank bigint, value numeric, flagged boolean, flag_reason text, total_players bigint)
language sql
security definer
stable
set search_path = public
as $$
  with scored as (
    select
      s.user_id, s.flagged, s.flag_reason, s.total_exp,
      case p_metric
        when 'level' then s.level::numeric
        when 'bosses' then s.boss_kills::numeric
        when 'kills' then s.total_kills::numeric
        when 'mining' then a.mining_level::numeric
        when 'herbalism' then a.herbalism_level::numeric
        when 'fishing' then a.fishing_level::numeric
        when 'cooking' then a.cooking_level::numeric
        when 'crafting' then a.crafting_level::numeric
        when 'alchemy' then a.alchemy_level::numeric
      end as v,
      case p_metric
        when 'mining' then a.mining_exp
        when 'herbalism' then a.herbalism_exp
        when 'fishing' then a.fishing_exp
        when 'cooking' then a.cooking_exp
        when 'crafting' then a.crafting_exp
        when 'alchemy' then a.alchemy_exp
        else 0
      end as t
    from public.player_stats s
    left join public.player_activity_stats a on a.user_id = s.user_id
  )
  select
    case when me.flagged or me.v is null then null else 1 + (
      select count(*) from scored o
      where not o.flagged and o.v is not null
        and (o.v, o.t, o.total_exp) > (me.v, me.t, me.total_exp)
    ) end,
    me.v,
    me.flagged,
    me.flag_reason,
    (select count(*) from scored o where not o.flagged and o.v is not null)
  from scored me
  where me.user_id = auth.uid();
$$;

revoke all on function public.idler_get_ranking(text, integer) from public, anon;
revoke all on function public.idler_my_rank(text) from public, anon;
grant execute on function public.idler_get_ranking(text, integer) to authenticated;
grant execute on function public.idler_my_rank(text) to authenticated;
