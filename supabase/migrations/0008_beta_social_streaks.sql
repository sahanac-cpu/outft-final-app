-- 0008 beta: ADDITIVE ONLY. follows, streaks, style personality, published-outfit read paths, RPCs.
alter table public.profiles add column if not exists style_personality text;
alter table public.profiles add column if not exists style_goals text[] not null default '{}';
alter table public.profiles add column if not exists inspirations text;

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(user_id) on delete cascade,
  followed_id uuid not null references public.profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);
alter table public.follows enable row level security;
create policy follows_select_own on public.follows for select using (auth.uid() = follower_id);
create policy follows_insert_own on public.follows for insert with check (auth.uid() = follower_id);
create policy follows_delete_own on public.follows for delete using (auth.uid() = follower_id);

create table if not exists public.user_streaks (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  last_logged_on date,
  updated_at timestamptz not null default now()
);
alter table public.user_streaks enable row level security;
create policy user_streaks_select_own on public.user_streaks for select using (auth.uid() = user_id);

-- public profiles + published outfits readable by signed-in users
create policy profiles_select_public on public.profiles for select to authenticated using (profile_visibility = 'public');
create policy outfits_select_published on public.outfits for select to authenticated
  using (visibility = 'published' and deleted_at is null and exists (select 1 from public.profiles p where p.user_id = owner_id and p.profile_visibility = 'public'));
create policy style_analyses_select_published on public.style_analyses for select to authenticated
  using (exists (select 1 from public.outfits o where o.id = outfit_id and o.visibility = 'published' and o.deleted_at is null));
create policy "published outfit objects read" on storage.objects for select to authenticated
  using (bucket_id = 'outfits' and exists (select 1 from public.outfits o where o.original_object_path = name and o.visibility = 'published' and o.deleted_at is null));

-- streak helper
create or replace function public.get_my_streak(p_local_date date default current_date)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'current', case when s.last_logged_on is null or s.last_logged_on < p_local_date - 1 then 0 else s.current_streak end,
    'longest', coalesce(s.longest_streak, 0),
    'last_logged_on', s.last_logged_on,
    'logged_today', coalesce(s.last_logged_on = p_local_date, false))
  from (select 1) x left join public.user_streaks s on s.user_id = auth.uid();
$$;

-- one call: create outfit + analysis + streak + DNA snapshot
create or replace function public.log_outfit(
  p_idem uuid, p_category text, p_caption text, p_captured_at timestamptz, p_local_date date,
  p_path text, p_aesthetics jsonb, p_tags jsonb, p_insight text, p_publish boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); oid uuid; jid uuid; aid uuid; st public.user_streaks; cur int; lng int; snap jsonb;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select id into oid from outfits where owner_id = uid and client_idempotency_key = p_idem;
  if oid is not null then return jsonb_build_object('outfit_id', oid, 'duplicate', true, 'streak', get_my_streak(p_local_date)); end if;
  insert into outfits(owner_id, client_idempotency_key, category, caption, captured_at, status, visibility, original_object_path)
    values (uid, p_idem, nullif(p_category,''), left(p_caption,300), p_captured_at, 'ready', 'private', p_path) returning id into oid;
  insert into analysis_jobs(outfit_id, owner_id, status, attempt_count, provider, model_version, prompt_version, queued_at, started_at, completed_at)
    values (oid, uid, 'succeeded', 1, 'anthropic', 'claude', 'outft-analysis-v1', now(), now(), now()) returning id into jid;
  insert into style_analyses(outfit_id, job_id, schema_version, model_version, prompt_version, garments, colors, traits, scores, confidence, insight)
    values (oid, jid, '1.0', 'claude', 'outft-analysis-v1', '[]', '[]',
      coalesce((select jsonb_agg(jsonb_build_object('label', t, 'confidence', 0.8)) from jsonb_array_elements_text(p_tags) t), '[]'),
      p_aesthetics, 0.8, left(p_insight,140)) returning id into aid;
  update outfits set latest_analysis_id = aid, visibility = case when p_publish then 'published' else 'private' end where id = oid;
  -- streak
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
    values (uid, 'avg-v1', now() - interval '90 days', now(), (snap->>'outfit_count')::int, snap->'aesthetics', '[]', snap->'tags');
  return jsonb_build_object('outfit_id', oid, 'streak', get_my_streak(p_local_date));
end $$;

create or replace function public.get_my_dna()
returns jsonb language sql stable security definer set search_path = public as $$
  with mine as (
    select sa.scores, sa.traits from outfits o join style_analyses sa on sa.id = o.latest_analysis_id
    where o.owner_id = auth.uid() and o.deleted_at is null),
  agg as (select e->>'label' lbl, sum((e->>'pct')::numeric) tot from mine, jsonb_array_elements(mine.scores) e group by 1),
  n as (select count(*)::int c from mine),
  tg as (select t->>'label' lbl, count(*) c from mine, jsonb_array_elements(mine.traits) t group by 1 order by 2 desc limit 8)
  select jsonb_build_object('outfit_count', (select c from n),
    'aesthetics', coalesce((select jsonb_agg(jsonb_build_object('label', lbl, 'pct', round(tot / greatest((select c from n),1))) order by tot desc) from (select * from agg order by tot desc limit 5) a), '[]'),
    'tags', coalesce((select jsonb_agg(lbl) from tg), '[]'));
$$;

-- shared: per-user average aesthetic vector for public profiles
create or replace function public._dna_vectors()
returns table(user_id uuid, lbl text, v numeric, n int) language sql stable security definer set search_path = public as $$
  select o.owner_id, e->>'label', avg((e->>'pct')::numeric), count(distinct o.id)::int
  from outfits o join style_analyses sa on sa.id = o.latest_analysis_id, jsonb_array_elements(sa.scores) e
  where o.deleted_at is null group by 1, 2;
$$;
revoke all on function public._dna_vectors() from public, anon, authenticated;

create or replace function public.get_style_twins(p_limit int default 20)
returns table(user_id uuid, username text, display_name text, match int, top_labels text[], outfit_count int, is_following boolean)
language sql stable security definer set search_path = public as $$
  with me as (select lbl, v from _dna_vectors() where user_id = auth.uid()),
  other as (select d.* from _dna_vectors() d join profiles p on p.user_id = d.user_id
            where d.user_id <> auth.uid() and p.profile_visibility = 'public'
              and not exists (select 1 from user_blocks b where (b.blocker_id = auth.uid() and b.blocked_id = d.user_id) or (b.blocker_id = d.user_id and b.blocked_id = auth.uid()))),
  sim as (select o.user_id,
            sum(o.v * coalesce(m.v,0)) / nullif(sqrt(sum(o.v*o.v)) * (select sqrt(sum(v*v)) from me), 0) cos
          from other o left join me m on m.lbl = o.lbl group by o.user_id)
  select p.user_id, p.username::text, p.display_name, round(coalesce(s.cos,0)*100)::int,
    (select array_agg(lbl order by v desc) from (select lbl, v from other x where x.user_id = p.user_id order by v desc limit 3) t),
    (select max(n) from other x where x.user_id = p.user_id),
    exists (select 1 from follows f where f.follower_id = auth.uid() and f.followed_id = p.user_id)
  from sim s join profiles p on p.user_id = s.user_id
  order by 4 desc limit p_limit;
$$;

create or replace function public.get_feed(p_limit int default 30)
returns table(outfit_id uuid, owner_id uuid, username text, display_name text, caption text, category text, captured_at timestamptz,
  path text, insight text, scores jsonb, is_following boolean, match int)
language sql stable security definer set search_path = public as $$
  with t as (select * from get_style_twins(200))
  select o.id, o.owner_id, p.username::text, p.display_name, o.caption, o.category, o.captured_at, o.original_object_path,
    sa.insight, sa.scores,
    exists (select 1 from follows f where f.follower_id = auth.uid() and f.followed_id = o.owner_id),
    coalesce((select t.match from t where t.user_id = o.owner_id), 0)
  from outfits o join profiles p on p.user_id = o.owner_id join style_analyses sa on sa.id = o.latest_analysis_id
  where o.visibility = 'published' and o.deleted_at is null and p.profile_visibility = 'public' and o.owner_id <> auth.uid()
    and not exists (select 1 from user_blocks b where (b.blocker_id = auth.uid() and b.blocked_id = o.owner_id) or (b.blocker_id = o.owner_id and b.blocked_id = auth.uid()))
  order by 11 desc, 12 desc, o.captured_at desc limit p_limit;
$$;

create or replace function public.toggle_follow(p_user uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_user = auth.uid() then raise exception 'invalid'; end if;
  if exists (select 1 from follows where follower_id = auth.uid() and followed_id = p_user) then
    delete from follows where follower_id = auth.uid() and followed_id = p_user; return false;
  end if;
  insert into follows(follower_id, followed_id) values (auth.uid(), p_user); return true;
end $$;

-- recommendations: friends (followed) + creators/twins + brands matched to DNA
create or replace function public.get_recommendations()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare dna jsonb := get_my_dna(); labels text[]; res jsonb;
begin
  select coalesce(array_agg(lower(e->>'label')), '{}') || coalesce((select array_agg(lower(t)) from jsonb_array_elements_text(dna->'tags') t), '{}')
    into labels from jsonb_array_elements(dna->'aesthetics') e;
  select jsonb_build_object(
    'friends', coalesce((select jsonb_agg(to_jsonb(f)) from (select * from get_feed(20) where is_following limit 6) f), '[]'),
    'twins', coalesce((select jsonb_agg(to_jsonb(t)) from (select * from get_style_twins(6)) t), '[]'),
    'brands', coalesce((select jsonb_agg(to_jsonb(b)) from (
        select sp.id, sp.brand, sp.caption, sp.dna_copy, sp.tags, sp.tone, sp.shop_url,
               (select count(*) from unnest(sp.tags) tg where lower(tg) = any(labels))::int + sp.weight as score
        from sponsored_placements sp
        where sp.active and (sp.starts_at is null or sp.starts_at <= now()) and (sp.ends_at is null or sp.ends_at > now())
        order by score desc limit 5) b), '[]'))
  into res;
  return res;
end $$;

revoke all on function public.get_my_streak(date), public.log_outfit(uuid,text,text,timestamptz,date,text,jsonb,jsonb,text,boolean),
  public.get_my_dna(), public.get_style_twins(int), public.get_feed(int), public.toggle_follow(uuid), public.get_recommendations() from public, anon;
grant execute on function public.get_my_streak(date), public.log_outfit(uuid,text,text,timestamptz,date,text,jsonb,jsonb,text,boolean),
  public.get_my_dna(), public.get_style_twins(int), public.get_feed(int), public.toggle_follow(uuid), public.get_recommendations() to authenticated;
