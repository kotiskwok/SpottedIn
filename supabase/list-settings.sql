-- List settings for everyone on a shared list (Dec 2026). Run once in Supabase → SQL Editor; safe to run again.
-- Before: only the owner could rename a list, add friends to it or make a new invite link.
-- After: anyone the list is shared with to plan (share_list) can too. What people get (share_list / share_map,
-- since "map" is the owner's own map), removing people and deleting the list stay the owner's.
-- The same changes are in lists.sql and push.sql for new setups.

create or replace function public.nyc_trips_guard() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.owner := old.owner;
  new.created_at := old.created_at;
  if old.owner is distinct from auth.uid() then
    new.owner_name := old.owner_name;
    new.share_list := old.share_list;
    new.share_map := old.share_map;
    if not old.share_list then
      new.name := old.name;
      new.invite_code := old.invite_code;
    end if;
  end if;
  return new;
end $$;

create or replace function public.nyc_add_trip_member(t uuid, friend uuid) returns text
  language plpgsql security definer set search_path = '' as $$
declare nm text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not exists (select 1 from public.nyc_trips x where x.id = t and (x.owner = auth.uid()
      or (x.share_list and exists (select 1 from public.nyc_trip_members m where m.trip_id = x.id and m.user_id = auth.uid())))) then raise exception 'Not your list'; end if;
  if friend = auth.uid() or exists (select 1 from public.nyc_trips x where x.id = t and x.owner = friend) then return null; end if;
  if not exists (select 1 from public.nyc_friends f where f.user_id = auth.uid() and f.friend_id = friend) then raise exception 'Not friends'; end if;
  select coalesce(nullif(trim(p.name), ''), '@' || nullif(p.username, ''), 'Friend') into nm from public.nyc_friend_profiles p where p.owner = friend;
  nm := coalesce(nm, 'Friend');
  insert into public.nyc_trip_members (trip_id, user_id, name, email)
  values (t, friend, nm, '')
  on conflict (trip_id, user_id) do nothing;
  return nm;
end $$;
revoke execute on function public.nyc_add_trip_member(uuid, uuid) from public, anon;
grant execute on function public.nyc_add_trip_member(uuid, uuid) to authenticated;

-- "Sonia added you to …" pushes: the owner or anyone who can plan on the list.
create or replace function public.nyc_push_targets_added(trip uuid, users uuid[])
  returns table (token text, platform text, trip_name text)
  language sql stable security definer set search_path = '' as $$
  select p.token, p.platform, t.name
  from public.nyc_trips t
  join public.nyc_trip_members m on m.trip_id = t.id and m.user_id = any(users)
  join public.nyc_push_tokens p on p.user_id = m.user_id
  where t.id = trip and p.user_id <> auth.uid()
    and (t.owner = auth.uid() or (t.share_list and exists (select 1 from public.nyc_trip_members me where me.trip_id = t.id and me.user_id = auth.uid())));
$$;
revoke all on function public.nyc_push_targets_added(uuid, uuid[]) from public, anon;
grant execute on function public.nyc_push_targets_added(uuid, uuid[]) to authenticated;
