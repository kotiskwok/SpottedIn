-- Spotted In Plus: the free AI meter. Run once in Supabase → SQL Editor → New query → Run (safe to re-run).
--
-- Free accounts get a number of AI reads a month (PLUS_FREE_AI in Vercel, 10 by default): pasting a link, Share → Spotted In,
-- From A Video, Search The Web, Vibe Search, Find What To Order and Find Their Booking Page. Plus accounts aren't limited
-- (a fair-use ceiling, PLUS_FAIR_AI, 500 by default). Who has Plus is answered by RevenueCat, never by this table.
--
-- The server reads the count before the AI runs (nyc_ai_used) and adds one only after a read worked (nyc_ai_add), so a
-- failed read never counts. There is no way to lower a count: people can only ever add to their own.

create table if not exists public.nyc_ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  month   text not null,                      -- 'YYYY-MM' in UTC
  n       integer not null default 0,
  primary key (user_id, month)
);
alter table public.nyc_ai_usage enable row level security;
drop policy if exists "AI usage: read your own" on public.nyc_ai_usage;
create policy "AI usage: read your own" on public.nyc_ai_usage for select to authenticated using (user_id = auth.uid());

-- Who is asking: the signed-in person, or (from the iPhone share sheet, which can't sign in) the owner of a share key.
create or replace function public.nyc_ai_who(k text default null) returns uuid
  language sql stable security definer set search_path = '' as $$
  select coalesce(auth.uid(), (select user_id from public.nyc_share_keys
    where k is not null and char_length(k) >= 48 and key_hash = encode(extensions.digest(k, 'sha256'), 'hex')));
$$;
revoke all on function public.nyc_ai_who(text) from public;

-- This month's count, and who it belongs to (the server needs the id to ask RevenueCat about Plus).
create or replace function public.nyc_ai_used(k text default null) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.nyc_ai_who(k); c integer;
begin
  if u is null then return null; end if;
  select n into c from public.nyc_ai_usage where user_id = u and month = to_char(now() at time zone 'utc', 'YYYY-MM');
  return jsonb_build_object('user', u, 'used', coalesce(c, 0));
end;
$$;

-- One more AI read this month. Returns the new count.
create or replace function public.nyc_ai_add(k text default null) returns integer
  language plpgsql security definer set search_path = '' as $$
declare u uuid := public.nyc_ai_who(k); c integer;
begin
  if u is null then raise exception 'Not signed in'; end if;
  insert into public.nyc_ai_usage (user_id, month, n) values (u, to_char(now() at time zone 'utc', 'YYYY-MM'), 1)
    on conflict (user_id, month) do update set n = public.nyc_ai_usage.n + 1
    returning n into c;
  return c;
end;
$$;

grant execute on function public.nyc_ai_used(text) to anon, authenticated;
grant execute on function public.nyc_ai_add(text) to anon, authenticated;
