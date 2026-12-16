-- Spotted In: Creator Guides (a creator's set of spots for a city, sorted into days, with a tip on each).
-- Run this once in Supabase → SQL Editor → New query → Run, after stories.sql. Safe to run again.
--
-- nyc_creators        one row per person who asked to make guides. Only Spotted In approves them:
--                       update public.nyc_creators set approved = true where handle = 'kotis';
-- nyc_guides          the guides. Published guides can be read by anyone (the app and the web link /?guide=<id>).
--                     Free only for now: price_cents stays 0 until paid guides arrive (Jan 1, 2027).
-- nyc_guide_saves     "Get Free" taps: the guides each person got (Plans → Guides → Guides You Got).
-- nyc_creator_follows Follow on a creator's page.
-- nyc_guide_reports   "Report" taps. A guide someone reported is hidden for them; at 3 reports it's hidden for everyone
--                     until Spotted In looks at it. Blocking a creator (nyc_blocks, from stories.sql) hides their guides.

create table if not exists public.nyc_creators (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  handle     text not null unique check (handle ~ '^[a-z0-9._]{2,30}$'),
  name       text not null default '' check (char_length(name) <= 80),
  bio        text not null default '' check (char_length(bio) <= 160),
  avatar     text not null default '' check (char_length(avatar) <= 500),
  approved   boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.nyc_guides (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null check (char_length(title) between 3 and 80),
  intro       text not null default '' check (char_length(intro) <= 400),
  city        text not null default '' check (char_length(city) <= 40),
  cover       text not null default '' check (char_length(cover) <= 500),
  days        integer not null default 1 check (days between 1 and 14),
  spots       jsonb not null default '[]'::jsonb check (jsonb_typeof(spots) = 'array' and jsonb_array_length(spots) between 1 and 60),
  price_cents integer not null default 0 check (price_cents = 0),
  status      text not null default 'published' check (status in ('draft', 'published', 'hidden')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists nyc_guides_owner on public.nyc_guides (owner, updated_at desc);
create index if not exists nyc_guides_new on public.nyc_guides (status, updated_at desc);

create table if not exists public.nyc_guide_saves (
  guide_id   uuid not null references public.nyc_guides (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (guide_id, user_id)
);
create index if not exists nyc_guide_saves_user on public.nyc_guide_saves (user_id, created_at desc);

create table if not exists public.nyc_creator_follows (
  creator    uuid not null references auth.users (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (creator, user_id)
);

create table if not exists public.nyc_guide_reports (
  guide_id   uuid not null references public.nyc_guides (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason     text not null default '' check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (guide_id, user_id)
);

-- Counts anyone may see (security definer: the tables themselves only show you your own rows).
create or replace function public.nyc_guide_report_count(g uuid) returns integer
  language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.nyc_guide_reports x where x.guide_id = g;
$$;
create or replace function public.nyc_guide_save_count(g uuid) returns integer
  language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.nyc_guide_saves x where x.guide_id = g;
$$;
create or replace function public.nyc_creator_follower_count(c uuid) returns integer
  language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.nyc_creator_follows x where x.creator = c;
$$;
create or replace function public.nyc_is_creator(u uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.nyc_creators c where c.user_id = u and c.approved);
$$;

-- A guide you reported, or from someone you blocked (or who blocked you). Security definer so the web (signed out)
-- can run the same check without reading those tables.
create or replace function public.nyc_guide_hidden_for_me(g uuid, o uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    exists (select 1 from public.nyc_guide_reports x where x.guide_id = g and x.user_id = auth.uid())
    or exists (select 1 from public.nyc_blocks b where (b.user_id = auth.uid() and b.blocked = o) or (b.user_id = o and b.blocked = auth.uid())));
$$;

-- Only Spotted In (the service role or the SQL Editor) can approve a creator: a person's own update keeps the old value.
create or replace function public.nyc_creators_keep_approval() returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' then
    new.approved := case when tg_op = 'INSERT' then false else old.approved end;
  end if;
  return new;
end $$;
drop trigger if exists nyc_creators_keep_approval on public.nyc_creators;
create trigger nyc_creators_keep_approval before insert or update on public.nyc_creators
  for each row execute function public.nyc_creators_keep_approval();

create or replace function public.nyc_guides_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); new.owner := old.owner; return new; end $$;
drop trigger if exists nyc_guides_touch on public.nyc_guides;
create trigger nyc_guides_touch before update on public.nyc_guides
  for each row execute function public.nyc_guides_touch();

alter table public.nyc_creators enable row level security;
alter table public.nyc_guides enable row level security;
alter table public.nyc_guide_saves enable row level security;
alter table public.nyc_creator_follows enable row level security;
alter table public.nyc_guide_reports enable row level security;

drop policy if exists "Creators: approved ones are public, you see your own" on public.nyc_creators;
create policy "Creators: approved ones are public, you see your own" on public.nyc_creators
  for select to anon, authenticated using (approved or user_id = auth.uid());
drop policy if exists "Creators: apply and edit your own" on public.nyc_creators;
create policy "Creators: apply and edit your own" on public.nyc_creators
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Creators: edit your own" on public.nyc_creators;
create policy "Creators: edit your own" on public.nyc_creators
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Guides: published ones are public, you see your own" on public.nyc_guides;
create policy "Guides: published ones are public, you see your own" on public.nyc_guides
  for select to anon, authenticated using (
    owner = auth.uid() or (
      status = 'published'
      and public.nyc_is_creator(owner)
      and public.nyc_guide_report_count(id) < 3
      and not public.nyc_guide_hidden_for_me(id, owner)));
drop policy if exists "Guides: approved creators make them" on public.nyc_guides;
create policy "Guides: approved creators make them" on public.nyc_guides
  for insert to authenticated with check (owner = auth.uid() and public.nyc_is_creator(auth.uid()));
drop policy if exists "Guides: edit your own" on public.nyc_guides;
create policy "Guides: edit your own" on public.nyc_guides
  for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid() and status <> 'hidden');
drop policy if exists "Guides: delete your own" on public.nyc_guides;
create policy "Guides: delete your own" on public.nyc_guides
  for delete to authenticated using (owner = auth.uid());

drop policy if exists "Guide saves: your own" on public.nyc_guide_saves;
create policy "Guide saves: your own" on public.nyc_guide_saves
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "Follows: your own" on public.nyc_creator_follows;
create policy "Follows: your own" on public.nyc_creator_follows
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and creator <> auth.uid());
drop policy if exists "Guide reports: file your own" on public.nyc_guide_reports;
create policy "Guide reports: file your own" on public.nyc_guide_reports
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Guide reports: see your own" on public.nyc_guide_reports;
create policy "Guide reports: see your own" on public.nyc_guide_reports
  for select to authenticated using (user_id = auth.uid());

grant select on public.nyc_creators to anon, authenticated;
grant insert, update on public.nyc_creators to authenticated;
grant select on public.nyc_guides to anon, authenticated;
grant insert, update, delete on public.nyc_guides to authenticated;
grant select, insert, delete on public.nyc_guide_saves to authenticated;
grant select, insert, delete on public.nyc_creator_follows to authenticated;
grant select, insert on public.nyc_guide_reports to authenticated;
grant execute on function public.nyc_guide_report_count(uuid), public.nyc_guide_save_count(uuid),
  public.nyc_creator_follower_count(uuid), public.nyc_is_creator(uuid), public.nyc_guide_hidden_for_me(uuid, uuid) to anon, authenticated;
