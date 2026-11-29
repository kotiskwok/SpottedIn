-- Spotted In Plus extras: beta testers get Plus for free, Plus codes Kotis hands out (best friends), and invite codes
-- that give both people 3 extra AI reads.
-- Run once in Supabase → SQL Editor → New query → Run, after supabase/plus.sql (safe to re-run).

-- ---- Beta testers (and anyone else Kotis gives Plus to) ----
-- Add someone:     insert into public.nyc_plus_comps (email, note) values ('friend@example.com', 'Beta tester');
-- Until a date:    insert into public.nyc_plus_comps (email, note, until) values ('friend@example.com', 'Beta', '2027-06-30');
-- Take it away:    delete from public.nyc_plus_comps where email = 'friend@example.com';
-- See the list:    select * from public.nyc_plus_comps order by added_at desc;
-- Matched by sign-in email (any capitalization). Works before they even make an account.
create table if not exists public.nyc_plus_comps (
  email    text primary key check (email = lower(email) and position('@' in email) > 1),
  note     text not null default '',
  until    date,                                -- empty = no end date
  added_at timestamptz not null default now()
);
alter table public.nyc_plus_comps enable row level security; -- no policies: only the SQL Editor and the functions below read it
create or replace function public.nyc_plus_comps_lower() returns trigger language plpgsql as $$
begin new.email := lower(trim(new.email)); return new; end; $$;
drop trigger if exists nyc_plus_comps_lower on public.nyc_plus_comps;
create trigger nyc_plus_comps_lower before insert or update on public.nyc_plus_comps for each row execute function public.nyc_plus_comps_lower();

-- ---- Plus codes (free Plus for people Kotis picks, e.g. best friends) ----
-- Make one:        insert into public.nyc_plus_codes (code, note, uses_left) values ('BESTIES', 'Best friends', 5);
-- For 3 months:    insert into public.nyc_plus_codes (code, note, uses_left, months) values ('SUMMER', 'Summer crew', 20, 3);
-- Stop a code:     update public.nyc_plus_codes set uses_left = 0 where code = 'BESTIES';
-- Who used it:     select * from public.nyc_plus_comps where note like 'Code %';
-- People type it in Your Account → Spotted In Plus → Have A Code? Using it adds their email to nyc_plus_comps.
create table if not exists public.nyc_plus_codes (
  code       text primary key check (code ~ '^[A-Z0-9]{4,20}$'),
  note       text not null default '',
  uses_left  integer not null default 1 check (uses_left >= 0),
  months     integer check (months is null or months > 0),          -- empty = Plus with no end date
  created_at timestamptz not null default now()
);
alter table public.nyc_plus_codes enable row level security; -- no policies: only the SQL Editor and the function below
create or replace function public.nyc_plus_codes_upper() returns trigger language plpgsql as $$
begin new.code := upper(trim(new.code)); return new; end; $$;
drop trigger if exists nyc_plus_codes_upper on public.nyc_plus_codes;
create trigger nyc_plus_codes_upper before insert or update on public.nyc_plus_codes for each row execute function public.nyc_plus_codes_upper();

-- ---- Invite codes ----
-- Everyone gets a 6-letter code (and the link spottedinapp.com/?ref=CODE). Someone new who signs up and enters it gets
-- 3 extra AI reads this month, and so does the person who invited them (up to 10 invites, 30 reads, a month).
create table if not exists public.nyc_ref_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code    text not null unique check (code ~ '^[A-Z2-9]{6}$')
);
alter table public.nyc_ref_codes enable row level security;
drop policy if exists "Invite codes: read your own" on public.nyc_ref_codes;
create policy "Invite codes: read your own" on public.nyc_ref_codes for select to authenticated using (user_id = auth.uid());

create table if not exists public.nyc_referrals (
  referee    uuid primary key references auth.users (id) on delete cascade,   -- each person can be invited once
  referrer   uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists nyc_referrals_referrer on public.nyc_referrals (referrer, created_at desc);
alter table public.nyc_referrals enable row level security;
drop policy if exists "Referrals: see your own" on public.nyc_referrals;
create policy "Referrals: see your own" on public.nyc_referrals for select to authenticated using (referrer = auth.uid() or referee = auth.uid());

-- Extra AI reads per month (from invites) live next to the count.
alter table public.nyc_ai_usage add column if not exists bonus integer not null default 0;

-- Your code (made the first time you ask).
create or replace function public.nyc_ref_code() returns text
  language plpgsql security definer set search_path = '' as $$
declare c text; letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select code into c from public.nyc_ref_codes where user_id = auth.uid();
  if c is not null then return c; end if;
  loop
    c := ''; for i in 1..6 loop c := c || substr(letters, 1 + floor(random() * length(letters))::int, 1); end loop;
    begin insert into public.nyc_ref_codes (user_id, code) values (auth.uid(), c); return c;
    exception when unique_violation then
      select code into c from public.nyc_ref_codes where user_id = auth.uid(); if c is not null then return c; end if;
    end;
  end loop;
end;
$$;

-- One box for both kinds of code: a Plus code Kotis made, or a friend's invite code.
-- Returns { ok, kind: 'plus', until } | { ok, kind: 'invite', name } | { ok: false, why: 'code' | 'used' | 'old' | 'self' | 'gone' }.
create or replace function public.nyc_code_redeem(c text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); k text := upper(regexp_replace(coalesce(c, ''), '[^A-Za-z0-9]', '', 'g')); g public.nyc_plus_codes; mail text; til date;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select * into g from public.nyc_plus_codes where code = k for update;
  if found then
    if g.uses_left <= 0 then return jsonb_build_object('ok', false, 'why', 'gone'); end if;
    select lower(email) into mail from auth.users where id = me;
    if mail is null then return jsonb_build_object('ok', false, 'why', 'code'); end if;
    if exists (select 1 from public.nyc_plus_comps where email = mail and (until is null or until >= (now() at time zone 'utc')::date)) then
      return jsonb_build_object('ok', false, 'why', 'used'); end if;
    til := case when g.months is null then null else ((now() at time zone 'utc') + make_interval(months => g.months))::date end;
    insert into public.nyc_plus_comps (email, note, until) values (mail, 'Code ' || g.code || coalesce(' · ' || nullif(g.note, ''), ''), til)
      on conflict (email) do update set note = excluded.note, until = excluded.until;
    update public.nyc_plus_codes set uses_left = uses_left - 1 where code = k;
    return jsonb_build_object('ok', true, 'kind', 'plus', 'until', til);
  end if;
  return public.nyc_ref_redeem(k) || jsonb_build_object('kind', 'invite');
end;
$$;
grant execute on function public.nyc_code_redeem(text) to authenticated;

-- Enter a friend's code. Only for accounts made in the last 14 days, once per person, never your own.
-- Returns { ok, name } or { ok: false, why: 'code' | 'used' | 'old' | 'self' }.
create or replace function public.nyc_ref_redeem(c text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); them uuid; made timestamptz; m text := to_char(now() at time zone 'utc', 'YYYY-MM'); n int; who text;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select user_id into them from public.nyc_ref_codes where code = upper(trim(c));
  if them is null then return jsonb_build_object('ok', false, 'why', 'code'); end if;
  if them = me then return jsonb_build_object('ok', false, 'why', 'self'); end if;
  if exists (select 1 from public.nyc_referrals where referee = me) then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  select created_at into made from auth.users where id = me;
  if made < now() - interval '14 days' then return jsonb_build_object('ok', false, 'why', 'old'); end if;
  insert into public.nyc_referrals (referee, referrer) values (me, them);
  insert into public.nyc_ai_usage (user_id, month, bonus) values (me, m, 3)
    on conflict (user_id, month) do update set bonus = public.nyc_ai_usage.bonus + 3;
  select count(*) into n from public.nyc_referrals where referrer = them and created_at >= date_trunc('month', now() at time zone 'utc');
  if n <= 10 then
    insert into public.nyc_ai_usage (user_id, month, bonus) values (them, m, 3)
      on conflict (user_id, month) do update set bonus = public.nyc_ai_usage.bonus + 3;
  end if;
  select coalesce(nullif(split_part(trim(raw_user_meta_data->>'name'), ' ', 1), ''), 'Your friend') into who from auth.users where id = them;
  return jsonb_build_object('ok', true, 'name', who);
end;
$$;
grant execute on function public.nyc_ref_code() to authenticated;
grant execute on function public.nyc_ref_redeem(text) to authenticated;

-- This month's count now also says the extra reads and whether Kotis gave this person Plus.
create or replace function public.nyc_ai_used(k text default null) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare u uuid := public.nyc_ai_who(k); c integer; b integer; comp date; has_comp boolean;
begin
  if u is null then return null; end if;
  select n, bonus into c, b from public.nyc_ai_usage where user_id = u and month = to_char(now() at time zone 'utc', 'YYYY-MM');
  select true, pc.until into has_comp, comp from public.nyc_plus_comps pc join auth.users au on lower(au.email) = pc.email
    where au.id = u and (pc.until is null or pc.until >= (now() at time zone 'utc')::date) limit 1;
  return jsonb_build_object('user', u, 'used', coalesce(c, 0), 'bonus', coalesce(b, 0),
    'comp', coalesce(has_comp, false), 'comp_until', comp,
    'invited', (select count(*) from public.nyc_referrals where referrer = u));
end;
$$;
grant execute on function public.nyc_ai_used(text) to anon, authenticated;
