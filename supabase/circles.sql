-- Circles: small groups of friends ("Brunch Girlies", "Work Lunch") with their own letter and colour,
-- like a subway line. Run once in Supabase → SQL Editor → New query → Run (safe to re-run).
-- Needs supabase/friends.sql first.
--
-- nyc_circles  one row per circle. The owner picks the name, letter, colour and members.
--              members are the owner's friends (checked when you save). member_names keeps their first
--              names so everyone in the circle can see who's in it, friends with them or not.
--
-- Verdicts (Loved It / It Was Fine / Skip It) need no table: they ride on each spot (place.verdict)
-- and reach friends in the snapshot in nyc_friend_profiles.data, like "been there" already does.

create table if not exists public.nyc_circles (
  id           uuid primary key default gen_random_uuid(),
  owner        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 40),
  letter       text not null check (char_length(letter) between 1 and 2),
  color        text not null default '#1B3DB8' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  members      uuid[] not null default '{}' check (cardinality(members) <= 20),
  member_names jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists nyc_circles_owner on public.nyc_circles (owner);
create index if not exists nyc_circles_members on public.nyc_circles using gin (members);

-- True when every id in m is one of your friends.
create or replace function public.nyc_all_friends(m uuid[]) returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce(bool_and(exists (select 1 from public.nyc_friends f where f.user_id = auth.uid() and f.friend_id = x)), true)
  from unnest(m) as x;
$$;

alter table public.nyc_circles enable row level security;

drop policy if exists "Circles: owner and members read" on public.nyc_circles;
create policy "Circles: owner and members read" on public.nyc_circles
  for select to authenticated using (owner = (select auth.uid()) or (select auth.uid()) = any (members));
drop policy if exists "Circles: make your own with friends" on public.nyc_circles;
create policy "Circles: make your own with friends" on public.nyc_circles
  for insert to authenticated with check (owner = (select auth.uid()) and public.nyc_all_friends(members));
drop policy if exists "Circles: edit your own with friends" on public.nyc_circles;
create policy "Circles: edit your own with friends" on public.nyc_circles
  for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()) and public.nyc_all_friends(members));
drop policy if exists "Circles: delete your own" on public.nyc_circles;
create policy "Circles: delete your own" on public.nyc_circles
  for delete to authenticated using (owner = (select auth.uid()));

-- A member can leave a circle they didn't make.
create or replace function public.nyc_circle_leave(c uuid) returns boolean
  language plpgsql security definer set search_path = '' as $$
begin
  update public.nyc_circles set members = array_remove(members, auth.uid()),
    member_names = member_names - auth.uid()::text, updated_at = now()
  where id = c and auth.uid() = any (members);
  return found;
end $$;
revoke all on function public.nyc_circle_leave(uuid) from public;
grant execute on function public.nyc_circle_leave(uuid) to authenticated;
revoke all on function public.nyc_all_friends(uuid[]) from public;
grant execute on function public.nyc_all_friends(uuid[]) to authenticated;
