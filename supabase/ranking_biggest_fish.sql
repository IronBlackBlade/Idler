-- ============================================================
-- Idler: największa ryba gracza w rankingu łowienia (najlepszy rekord ze wszystkich gatunków, w cm).
-- Uruchom: SQL Editor → New query → wklej → Run. Można uruchomić ponownie.
-- Wymaga wcześniejszego ranking_activities.sql (jest w _wszystko.sql przed tym plikiem).
-- Rekordy gatunków klient zapisuje w player.fishing.statistics.recordsByItem; wyzwalacz na
-- cloud_saves wyciąga z nich największy (z limitem 2000 cm) i zapisuje w player_activity_stats.
-- Funkcja idler_get_ranking dostaje nową kolumnę `detail` (dla rankingu 'fishing': "id_ryby|centymetry").
-- ============================================================

alter table public.player_activity_stats add column if not exists biggest_fish_cm numeric not null default 0;
alter table public.player_activity_stats add column if not exists biggest_fish_item text;

create or replace function public.idler_sync_activity_stats(p_user uuid, p_save text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player jsonb;
  v_fish_cm numeric := 0;
  v_fish_item text := null;
begin
  v_player := (p_save::jsonb) -> 'player';

  if v_player is null or jsonb_typeof(v_player) <> 'object' then
    return;
  end if;

  -- Największa ryba: maksimum z rekordów gatunków (player.fishing.statistics.recordsByItem[id].sizeCm).
  begin
    select r.key, least(greatest((r.value ->> 'sizeCm')::numeric, 0), 2000)
      into v_fish_item, v_fish_cm
    from jsonb_each(v_player -> 'fishing' -> 'statistics' -> 'recordsByItem') r
    where jsonb_typeof(r.value -> 'sizeCm') = 'number'
    order by (r.value ->> 'sizeCm')::numeric desc
    limit 1;
  exception when others then
    v_fish_cm := 0;
    v_fish_item := null;
  end;

  v_fish_cm := coalesce(v_fish_cm, 0);

  insert into public.player_activity_stats as a (
    user_id,
    mining_level, mining_exp, herbalism_level, herbalism_exp,
    fishing_level, fishing_exp, cooking_level, cooking_exp,
    crafting_level, crafting_exp, alchemy_level, alchemy_exp,
    biggest_fish_cm, biggest_fish_item, updated_at
  ) values (
    p_user,
    public.idler_activity_level(v_player, 'mining'), public.idler_activity_exp(v_player, 'mining'),
    public.idler_activity_level(v_player, 'herbalism'), public.idler_activity_exp(v_player, 'herbalism'),
    public.idler_activity_level(v_player, 'fishing'), public.idler_activity_exp(v_player, 'fishing'),
    public.idler_activity_level(v_player, 'cooking'), public.idler_activity_exp(v_player, 'cooking'),
    public.idler_activity_level(v_player, 'crafting'), public.idler_activity_exp(v_player, 'crafting'),
    public.idler_activity_level(v_player, 'alchemy'), public.idler_activity_exp(v_player, 'alchemy'),
    v_fish_cm, case when v_fish_cm > 0 then v_fish_item else null end, now()
  )
  on conflict (user_id) do update set
    mining_level = excluded.mining_level, mining_exp = excluded.mining_exp,
    herbalism_level = excluded.herbalism_level, herbalism_exp = excluded.herbalism_exp,
    fishing_level = excluded.fishing_level, fishing_exp = excluded.fishing_exp,
    cooking_level = excluded.cooking_level, cooking_exp = excluded.cooking_exp,
    crafting_level = excluded.crafting_level, crafting_exp = excluded.crafting_exp,
    alchemy_level = excluded.alchemy_level, alchemy_exp = excluded.alchemy_exp,
    biggest_fish_cm = excluded.biggest_fish_cm, biggest_fish_item = excluded.biggest_fish_item,
    updated_at = now();
end;
$$;

revoke all on function public.idler_sync_activity_stats(uuid, text) from public, anon, authenticated;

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

-- ---------- Ranking: nowy wskaźnik ----------

drop function if exists public.idler_get_ranking(text, integer);

create or replace function public.idler_get_ranking(p_metric text, p_limit integer default 50)
returns table (rank bigint, username text, value numeric, level integer, is_me boolean, avatar_id text, detail text)
language sql
security definer
stable
set search_path = public
as $$
  select ranked.rank, ranked.username, ranked.value, ranked.level, ranked.is_me, ranked.avatar_id, ranked.detail
  from (
    select
      row_number() over (order by m.v desc, m.t desc, s.total_exp desc, s.updated_at asc) as rank,
      coalesce(p.username, 'gracz') as username,
      m.v as value,
      s.level as level,
      (s.user_id = auth.uid()) as is_me,
      p.avatar_id as avatar_id,
      m.d as detail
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
        end as t,
        case p_metric
          when 'fishing' then case when a.biggest_fish_cm > 0 then a.biggest_fish_item || '|' || a.biggest_fish_cm::text end
          else null
        end as d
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
