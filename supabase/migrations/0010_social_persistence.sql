-- 0010: additive. Persists comments, likes, saved boards and direct messages (previously mock / phone-only).
-- Creates new tables, functions and policies only; changes or drops nothing existing.

create or replace function public.can_see_outfit(p_outfit uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from outfits o where o.id = p_outfit and o.deleted_at is null and (
      o.owner_id = auth.uid()
      or (o.visibility = 'published' and exists (select 1 from profiles p where p.user_id = o.owner_id and p.profile_visibility = 'public'))
    ));
$$;

create table public.outfit_comments (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index on public.outfit_comments (outfit_id, created_at);
alter table public.outfit_comments enable row level security;
create policy comments_select on public.outfit_comments for select to authenticated using (public.can_see_outfit(outfit_id));
create policy comments_insert on public.outfit_comments for insert to authenticated with check (author_id = auth.uid() and public.can_see_outfit(outfit_id));
create policy comments_delete_own on public.outfit_comments for delete to authenticated using (author_id = auth.uid());

create table public.outfit_likes (
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (outfit_id, user_id)
);
alter table public.outfit_likes enable row level security;
create policy likes_select on public.outfit_likes for select to authenticated using (public.can_see_outfit(outfit_id));
create policy likes_insert on public.outfit_likes for insert to authenticated with check (user_id = auth.uid() and public.can_see_outfit(outfit_id));
create policy likes_delete_own on public.outfit_likes for delete to authenticated using (user_id = auth.uid());

create table public.saved_outfits (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  board text not null check (char_length(board) between 1 and 40),
  created_at timestamptz not null default now(),
  primary key (user_id, outfit_id)
);
alter table public.saved_outfits enable row level security;
create policy saved_select_own on public.saved_outfits for select to authenticated using (user_id = auth.uid());
create policy saved_insert_own on public.saved_outfits for insert to authenticated with check (user_id = auth.uid() and public.can_see_outfit(outfit_id));
create policy saved_update_own on public.saved_outfits for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy saved_delete_own on public.saved_outfits for delete to authenticated using (user_id = auth.uid());

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);
create index on public.messages (sender_id, created_at);
create index on public.messages (recipient_id, created_at);
alter table public.messages enable row level security;
create policy messages_select on public.messages for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy messages_insert on public.messages for insert to authenticated with check (
  sender_id = auth.uid()
  and not exists (select 1 from user_blocks b where (b.blocker_id = recipient_id and b.blocked_id = auth.uid()) or (b.blocker_id = auth.uid() and b.blocked_id = recipient_id)));

-- Inbox: last message per partner, with the partner's name.
create or replace function public.get_conversations() returns table(partner_id uuid, username text, display_name text, last_body text, last_at timestamptz, last_from_me boolean)
language sql stable security definer set search_path = public as $$
  select distinct on (m.partner) m.partner, p.username::text, p.display_name, m.body, m.created_at, m.sender_id = auth.uid()
  from (select x.*, case when x.sender_id = auth.uid() then x.recipient_id else x.sender_id end as partner
        from messages x where x.sender_id = auth.uid() or x.recipient_id = auth.uid()) m
  left join profiles p on p.user_id = m.partner and p.profile_visibility = 'public'
  order by m.partner, m.created_at desc;
$$;

-- Public card for another user (respects profile visibility).
create or replace function public.get_profile_card(p_user uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'user_id', p.user_id, 'username', p.username::text, 'display_name', p.display_name, 'since', p.created_at,
    'outfit_count', (select count(*) from outfits o where o.owner_id = p.user_id and o.deleted_at is null and o.visibility = 'published'),
    'followers', (select count(*) from follows f where f.followed_id = p.user_id),
    'streak', coalesce((select s.current_streak from user_streaks s where s.user_id = p.user_id), 0),
    'is_following', exists (select 1 from follows f where f.follower_id = auth.uid() and f.followed_id = p.user_id),
    'latest', (select json_build_object('outfit_id', o.id, 'caption', o.caption, 'path', o.original_object_path, 'captured_at', o.captured_at)
               from outfits o where o.owner_id = p.user_id and o.deleted_at is null and o.visibility = 'published' order by o.captured_at desc limit 1))
  from profiles p where p.user_id = p_user and (p.profile_visibility = 'public' or p.user_id = auth.uid());
$$;

-- like / comment counts for a set of outfits
create or replace function public.get_outfit_social(p_ids uuid[]) returns table(outfit_id uuid, likes bigint, comments bigint, liked boolean)
language sql stable security definer set search_path = public as $$
  select o, (select count(*) from outfit_likes l where l.outfit_id = o),
         (select count(*) from outfit_comments c where c.outfit_id = o),
         exists (select 1 from outfit_likes l where l.outfit_id = o and l.user_id = auth.uid())
  from unnest(p_ids) o where public.can_see_outfit(o);
$$;

revoke all on function public.can_see_outfit(uuid), public.get_conversations(), public.get_profile_card(uuid), public.get_outfit_social(uuid[]) from public, anon;
grant execute on function public.can_see_outfit(uuid), public.get_conversations(), public.get_profile_card(uuid), public.get_outfit_social(uuid[]) to authenticated;
