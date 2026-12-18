-- Spotted In: Creator Guides (a creator's set of spots for a city, sorted into days, with a tip on each).
-- Run this in Supabase → SQL Editor → New query → Run, after stories.sql. Safe to run again (and run it again after
-- an update to this file).
--
-- nyc_creators        one row per person who asked to make guides. Only Spotted In approves them:
--                       update public.nyc_creators set approved = true where handle = 'kotis';
-- nyc_guides          the guides. Published guides can be read by anyone (the app and the web link /?guide=<id>).
--                     price_cents is 0 (free) or one of the store prices below.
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

-- ── Paid guides (Jan 1, 2027) ──────────────────────────────────────────────────────────────────────────────────────
-- Buyers pay with an in-app purchase: one consumable store product per price ("guide_500" = $4.99; the id is the price plus one cent), set up in App Store
-- Connect, Google Play Console and RevenueCat. /api/guides checks each purchase with RevenueCat, then records it here
-- and unlocks the guide. Creators get 75% of what Spotted In receives, paid monthly on the 15th (through Stripe Connect)
-- for sales from two months before, once they're owed $10 or more. Kotis approves each month's payouts in the app.
--
-- nyc_guides.spots     only the owner and people who got the guide can read every spot. Everyone else reads them
--                      through nyc_guide_spots(), which shows the first 3 spots of a paid guide and only the area of the rest.
-- nyc_guide_sales      one row per purchase. Only the server writes it.
-- nyc_payouts          one row per monthly payout run (draft, then sent), with one nyc_payout_items row per creator.

alter table public.nyc_guides drop constraint if exists nyc_guides_price_cents_check;
alter table public.nyc_guides add constraint nyc_guides_price_cents_check
  check (price_cents = 0 or (price_cents between 99 and 4999 and price_cents % 100 = 99));
alter table public.nyc_guides add column if not exists spot_count integer generated always as (jsonb_array_length(spots)) stored;

alter table public.nyc_creators add column if not exists stripe_account text not null default '';
alter table public.nyc_creators add column if not exists payouts_ready boolean not null default false;

-- Approval and payout details are Spotted In's to set: a person's own edit keeps the old values.
create or replace function public.nyc_creators_keep_approval() returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' then
    if tg_op = 'INSERT' then
      new.approved := false; new.stripe_account := ''; new.payouts_ready := false;
    else
      new.approved := old.approved; new.stripe_account := old.stripe_account; new.payouts_ready := old.payouts_ready;
    end if;
  end if;
  return new;
end $$;

-- A paid guide needs payouts set up first.
create or replace function public.nyc_guides_price_ok() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.price_cents > 0 and coalesce(auth.role(), '') = 'authenticated'
     and not exists (select 1 from public.nyc_creators c where c.user_id = new.owner and c.approved and c.payouts_ready) then
    raise exception 'Set up payouts before selling a guide.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists nyc_guides_price_ok on public.nyc_guides;
create trigger nyc_guides_price_ok before insert or update on public.nyc_guides
  for each row execute function public.nyc_guides_price_ok();

create table if not exists public.nyc_guide_sales (
  id             uuid primary key default gen_random_uuid(),
  guide_id       uuid references public.nyc_guides (id) on delete set null,
  buyer          uuid references auth.users (id) on delete set null,
  creator        uuid not null references auth.users (id) on delete cascade,
  store          text not null default '',
  product_id     text not null default '',
  store_tx       text not null unique,
  price_cents    integer not null,
  net_cents      integer not null,
  creator_cents  integer not null,
  sandbox        boolean not null default false,
  purchased_at   timestamptz not null default now(),
  refunded_at    timestamptz,
  payout_id      uuid,
  clawback_id    uuid
);
create index if not exists nyc_guide_sales_creator on public.nyc_guide_sales (creator, purchased_at);

create table if not exists public.nyc_payouts (
  id          uuid primary key default gen_random_uuid(),
  cutoff      timestamptz not null,
  pay_date    date not null,
  status      text not null default 'draft' check (status in ('draft', 'sent')),
  total_cents integer not null default 0,
  created_at  timestamptz not null default now(),
  sent_at     timestamptz
);
create table if not exists public.nyc_payout_items (
  payout_id    uuid not null references public.nyc_payouts (id) on delete cascade,
  creator      uuid not null references auth.users (id) on delete cascade,
  amount_cents integer not null,
  sale_ids     uuid[] not null default '{}',
  clawback_ids uuid[] not null default '{}',
  status       text not null default 'draft' check (status in ('draft', 'sent', 'failed')),
  transfer_id  text not null default '',
  error        text not null default '',
  primary key (payout_id, creator)
);
alter table public.nyc_guide_sales enable row level security;
alter table public.nyc_payouts enable row level security;
alter table public.nyc_payout_items enable row level security;
-- No policies: only the server (service role) reads and writes these. Creators see their totals through nyc_my_earnings().

-- Whether you may read every spot of a guide: it's free, it's yours, or you got it.
create or replace function public.nyc_guide_full(g uuid, o uuid, price integer) returns boolean
  language sql stable security definer set search_path = '' as $$
  select price = 0 or o = auth.uid()
    or (auth.uid() is not null and exists (select 1 from public.nyc_guide_saves s where s.guide_id = g and s.user_id = auth.uid()));
$$;

-- Spots for the guides you can see. A paid guide you haven't got: the first 3 spots, then only the area of each other one.
create or replace function public.nyc_guide_spots(ids uuid[]) returns table (id uuid, spots jsonb, locked integer)
  language sql stable security definer set search_path = '' as $$
  select g.id,
    case when public.nyc_guide_full(g.id, g.owner, g.price_cents) then g.spots
      else coalesce((select jsonb_agg(case when e.n <= 3 then e.v
          else jsonb_build_object('name', '', 'area', coalesce(e.v->>'area', ''), 'catName', coalesce(e.v->>'catName', ''),
            'catColor', coalesce(e.v->>'catColor', ''), 'emoji', coalesce(e.v->>'emoji', ''), 'day', coalesce(e.v->'day', '1'::jsonb), 'locked', true)
          end order by e.n) from jsonb_array_elements(g.spots) with ordinality as e(v, n)), '[]'::jsonb) end,
    case when public.nyc_guide_full(g.id, g.owner, g.price_cents) then 0 else greatest(jsonb_array_length(g.spots) - 3, 0) end
  from public.nyc_guides g
  where g.id = any(ids) and (g.owner = auth.uid() or (g.status = 'published' and public.nyc_is_creator(g.owner)
    and public.nyc_guide_report_count(g.id) < 3 and not public.nyc_guide_hidden_for_me(g.id, g.owner)));
$$;

-- What a creator has earned: owed (not paid yet), the next payout date for the oldest of it, and paid so far.
create or replace function public.nyc_my_earnings() returns jsonb
  language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'sales', count(*) filter (where s.refunded_at is null),
    'owed_cents', coalesce(sum(s.creator_cents) filter (where s.refunded_at is null and s.payout_id is null), 0)
      - coalesce(sum(s.creator_cents) filter (where s.refunded_at is not null and s.payout_id is not null and s.clawback_id is null), 0),
    'paid_cents', coalesce(sum(s.creator_cents) filter (where s.payout_id is not null), 0)
      - coalesce(sum(s.creator_cents) filter (where s.clawback_id is not null), 0),
    'oldest_owed', min(s.purchased_at) filter (where s.refunded_at is null and s.payout_id is null))
  from public.nyc_guide_sales s where s.creator = auth.uid() and not s.sandbox;
$$;

-- Saves: "Get Free" on free guides only. Paid guides are added by the server after the purchase checks out.
create or replace function public.nyc_guide_is_free(g uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.nyc_guides x where x.id = g and x.price_cents = 0);
$$;
drop policy if exists "Guide saves: your own" on public.nyc_guide_saves;
drop policy if exists "Guide saves: see your own" on public.nyc_guide_saves;
create policy "Guide saves: see your own" on public.nyc_guide_saves
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "Guide saves: get free guides" on public.nyc_guide_saves;
create policy "Guide saves: get free guides" on public.nyc_guide_saves
  for insert to authenticated with check (user_id = auth.uid() and public.nyc_guide_is_free(guide_id));
drop policy if exists "Guide saves: remove free guides" on public.nyc_guide_saves;
create policy "Guide saves: remove free guides" on public.nyc_guide_saves
  for delete to authenticated using (user_id = auth.uid() and public.nyc_guide_is_free(guide_id));

-- Every column but the spots can be read directly; the spots come through nyc_guide_spots().
revoke select on public.nyc_guides from anon, authenticated;
grant select (id, owner, title, intro, city, cover, days, price_cents, status, created_at, updated_at, spot_count)
  on public.nyc_guides to anon, authenticated;
grant execute on function public.nyc_guide_full(uuid, uuid, integer), public.nyc_guide_spots(uuid[]), public.nyc_guide_is_free(uuid) to anon, authenticated;
grant execute on function public.nyc_my_earnings() to authenticated;

-- Recommendations (Plans → Guides → Picked for You): how many people got each guide, in one call.
create or replace function public.nyc_guide_save_counts(ids uuid[]) returns table (id uuid, n integer)
  language sql stable security definer set search_path = '' as $$
  select x.guide_id, count(*)::integer from public.nyc_guide_saves x where x.guide_id = any(ids) group by x.guide_id;
$$;
grant execute on function public.nyc_guide_save_counts(uuid[]) to anon, authenticated;
