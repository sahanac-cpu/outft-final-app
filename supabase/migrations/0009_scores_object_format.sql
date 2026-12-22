-- 0009: style_analyses.scores is an OBJECT {label: pct} (existing convention). Re-create the 0008 functions to match.
create or replace function public._scores_arr(s jsonb) returns jsonb language sql immutable as $$
  select case jsonb_typeof(s)
    when 'object' then coalesce((select jsonb_agg(jsonb_build_object('label', k, 'pct', v::numeric) order by v::numeric desc) from jsonb_each_text(s) t(k, v)), '[]'::jsonb)
    when 'array' then s else '[]'::jsonb end $$;
create or replace function public._tags_arr(t jsonb) returns jsonb language sql immutable as $$
  select case jsonb_typeof(t)
    when 'array' then coalesce((select jsonb_agg(coalesce(x->>'label', x #>> '{}')) from jsonb_array_elements(t) x), '[]'::jsonb)
    else '[]'::jsonb end $$;

create or replace function public.log_outfit(
  p_idem uuid, p_category text, p_caption text, p_captured_at timestamptz, p_local_date date,
  p_path text, p_aesthetics jsonb, p_tags jsonb, p_insight text, p_publish boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); oid uuid; jid uuid; aid uuid; st public.user_streaks; cur int; lng int; snap jsonb; scores_obj jsonb;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select id into oid from outfits where owner_id = uid and client_idempotency_key = p_idem;
  if oid is not null then return jsonb_build_object('outfit_id', oid, 'duplicate', true, 'streak', get_my_streak(p_local_date)); end if;
  select coalesce(jsonb_object_agg(e->>'label', (e->>'pct')::numeric), '{}') into scores_obj from jsonb_array_elements(p_aesthetics) e;
  insert into outfits(owner_id, client_idempotency_key, category, caption, captured_at, status, visibility, original_object_path)
    values (uid, p_idem, nullif(p_category,''), left(p_caption,300), p_captured_at, 'ready', 'private', p_path) returning id into oid;
  insert into analysis_jobs(outfit_id, owner_id, status, attempt_count, provider, model_version, prompt_version, queued_at, started_at, completed_at)
    values (oid, uid, 'succeeded', 1, 'anthropic', 'claude', 'outft-analysis-v1', now(), now(), now()) returning id into jid;
  insert into style_analyses(outfit_id, job_id, schema_version, model_version, prompt_version, garments, colors, traits, scores, confidence, insight)
    values (oid, jid, '1.0', 'claude', 'outft-analysis-v1', '[]', '[]',
      coalesce((select jsonb_agg(jsonb_build_object('label', t, 'confidence', 0.8)) from jsonb_array_elements_text(p_tags) t), '[]'),
      scores_obj, 0.8, left(p_insight,140)) returning id into aid;
  update outfits set latest_analysis_id = aid, visibility = case when p_publish then 'published' else 'private' end where id = oid;
  insert into user_streaks(user_id) values (uid) on conflict do nothing;
  select * into st from user_streaks where user_id = uid for update;
  if st.last_logged_on = p_local_date then cur := st.current_streak;
  elsif st.last_logged_on = p_local_date - 1 then cur := st.current_streak + 1;
  else cur := 1; end if;
  lng := greatest(st.longest_streak, cur);
  update user_streaks set current_streak = cur, longest_streak = lng,
    last_logged_on = greatest(coalesce(st.last_logged_on, p_local_date), p_local_date), updated_at = now() where user_id = uid;
  snap := get_my_dna();
  insert into style_dna_snapshots(user_id, algorithm_version, window_start, window_end, outfit_count, scores, colors, traits)
    values (uid, 'avg-v1', now() - interval '90 days', now(), (snap->>'outfit_count')::int,
      (select coalesce(jsonb_object_agg(e->>'label', (e->>'pct')::numeric), '{}') from jsonb_array_elements(snap->'aesthetics') e), '[]', snap->'tags');
  return jsonb_build_object('outfit_id', oid, 'streak', get_my_streak(p_local_date));
end $$;

create or replace function public.get_my_dna()
returns jsonb language sql stable security definer set search_path = public as $$
  with mine as (
    select _scores_arr(sa.scores) scores, _tags_arr(sa.traits) traits from outfits o join style_analyses sa on sa.id = o.latest_analysis_id
    where o.owner_id = auth.uid() and o.deleted_at is null),
  agg as (select e->>'label' lbl, sum((e->>'pct')::numeric) tot from mine, jsonb_array_elements(mine.scores) e group by 1),
  n as (select count(*)::int c from mine),
  tg as (select t lbl, count(*) c from mine, jsonb_array_elements_text(mine.traits) t group by 1 order by 2 desc limit 8)
  select jsonb_build_object('outfit_count', (select c from n),
    'aesthetics', coalesce((select jsonb_agg(jsonb_build_object('label', lbl, 'pct', round(tot / greatest((select c from n),1))) order by tot desc) from (select * from agg order by tot desc limit 5) a), '[]'),
    'tags', coalesce((select jsonb_agg(lbl) from tg), '[]'));
$$;

create or replace function public._dna_vectors()
returns table(user_id uuid, lbl text, v numeric, n int) language sql stable security definer set search_path = public as $$
  select o.owner_id, e->>'label', avg((e->>'pct')::numeric), count(distinct o.id)::int
  from outfits o join style_analyses sa on sa.id = o.latest_analysis_id, jsonb_array_elements(_scores_arr(sa.scores)) e
  where o.deleted_at is null group by 1, 2;
$$;
revoke all on function public._dna_vectors() from public, anon, authenticated;

create or replace function public.get_feed(p_limit int default 30)
returns table(outfit_id uuid, owner_id uuid, username text, display_name text, caption text, category text, captured_at timestamptz,
  path text, insight text, scores jsonb, is_following boolean, match int)
language sql stable security definer set search_path = public as $$
  with t as (select * from get_style_twins(200))
  select o.id, o.owner_id, p.username::text, p.display_name, o.caption, o.category, o.captured_at, o.original_object_path,
    sa.insight, _scores_arr(sa.scores),
    exists (select 1 from follows f where f.follower_id = auth.uid() and f.followed_id = o.owner_id),
    coalesce((select t.match from t where t.user_id = o.owner_id), 0)
  from outfits o join profiles p on p.user_id = o.owner_id join style_analyses sa on sa.id = o.latest_analysis_id
  where o.visibility = 'published' and o.deleted_at is null and p.profile_visibility = 'public' and o.owner_id <> auth.uid()
    and not exists (select 1 from user_blocks b where (b.blocker_id = auth.uid() and b.blocked_id = o.owner_id) or (b.blocker_id = o.owner_id and b.blocked_id = auth.uid()))
  order by 11 desc, 12 desc, o.captured_at desc limit p_limit;
$$;
revoke all on function public._scores_arr(jsonb), public._tags_arr(jsonb) from public, anon;
grant execute on function public._scores_arr(jsonb), public._tags_arr(jsonb) to authenticated;
