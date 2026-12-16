-- Spotted In: Stories (a photo of a spot you're at, seen by your friends for 24 hours) and likes on friends'
-- activity. Run this once in Supabase → SQL Editor → New query → Run, after friends.sql. Safe to run again.
--
-- nyc_stories        one row per story: the photo (in the "avatars" bucket, <user id>/story-<id>.jpg), an optional
--                    line of text and the spot it's tagged to. Friends see it until expires_at (24 hours).
-- nyc_story_reports  "Report" taps. A story someone reported is hidden for them; at 3 reports it's hidden for everyone.
-- nyc_blocks         "Block" taps (shared with reviews.sql): you no longer see that person's stories or reviews.
-- nyc_likes          a heart on a friend's activity card (item = "<spot id>|<verb>").
-- (Apple asks apps with posts from other people to offer report and block, and to act on reports within 24 hours.)

create table if not exists public.nyc_stories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null default '' check (char_length(name) <= 80),
  photo      text not null check (char_length(photo) between 10 and 500),
  caption    text not null default '' check (char_length(caption) <= 200),
  spot       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create index if not exists nyc_stories_user on public.nyc_stories (user_id, created_at desc);
create index if not exists nyc_stories_live on public.nyc_stories (expires_at);

create table if not exists public.nyc_story_reports (
  story_id   uuid not null references public.nyc_stories (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason     text not null default '' check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

create table if not exists public.nyc_blocks (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  blocked    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked)
);

create table if not exists public.nyc_likes (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  owner      uuid not null references auth.users (id) on delete cascade,
  item       text not null check (char_length(item) between 1 and 200),
  created_at timestamptz not null default now(),
  primary key (user_id, owner, item)
);
create index if not exists nyc_likes_owner on public.nyc_likes (owner, item);

-- How many people reported a story (security definer: policies can count all reports, not just your own).
create or replace function public.nyc_story_report_count(s uuid) returns integer
  language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.nyc_story_reports x where x.story_id = s;
$$;

alter table public.nyc_stories enable row level security;
alter table public.nyc_story_reports enable row level security;
alter table public.nyc_blocks enable row level security;
alter table public.nyc_likes enable row level security;

drop policy if exists "Stories: you and your friends read" on public.nyc_stories;
create policy "Stories: you and your friends read" on public.nyc_stories
  for select to authenticated using (
    user_id = auth.uid() or (
      expires_at > now()
      and public.nyc_is_friend(user_id)
      and public.nyc_story_report_count(id) < 3
      and not exists (select 1 from public.nyc_story_reports x where x.story_id = id and x.user_id = auth.uid())
      and not exists (select 1 from public.nyc_blocks b where b.user_id = auth.uid() and b.blocked = nyc_stories.user_id)
      and not exists (select 1 from public.nyc_blocks b where b.user_id = nyc_stories.user_id and b.blocked = auth.uid())));
drop policy if exists "Stories: post your own" on public.nyc_stories;
create policy "Stories: post your own" on public.nyc_stories
  for insert to authenticated with check (user_id = auth.uid() and expires_at <= now() + interval '25 hours');
drop policy if exists "Stories: delete your own" on public.nyc_stories;
create policy "Stories: delete your own" on public.nyc_stories
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "Story reports: file your own" on public.nyc_story_reports;
create policy "Story reports: file your own" on public.nyc_story_reports
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Story reports: see your own" on public.nyc_story_reports;
create policy "Story reports: see your own" on public.nyc_story_reports
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "Blocks: your own" on public.nyc_blocks;
create policy "Blocks: your own" on public.nyc_blocks
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Likes: you, the person liked and their friends read" on public.nyc_likes;
create policy "Likes: you, the person liked and their friends read" on public.nyc_likes
  for select to authenticated using (user_id = auth.uid() or owner = auth.uid() or public.nyc_is_friend(owner));
drop policy if exists "Likes: like your friends' things" on public.nyc_likes;
create policy "Likes: like your friends' things" on public.nyc_likes
  for insert to authenticated with check (user_id = auth.uid() and (owner = auth.uid() or public.nyc_is_friend(owner)));
drop policy if exists "Likes: take back your own" on public.nyc_likes;
create policy "Likes: take back your own" on public.nyc_likes
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.nyc_stories to authenticated;
grant select, insert on public.nyc_story_reports to authenticated;
grant select, insert, delete on public.nyc_blocks to authenticated;
grant select, insert, delete on public.nyc_likes to authenticated;
