-- Spotted In: paid lists. Creators sell a list at their own price; buyers unlock it.
-- Run once in Supabase → SQL Editor → New query → Run (safe to re-run).
--
-- nyc_creators        one row per creator: their Stripe connected account and fee rate. Written by api/pay.js only.
-- nyc_paid_lists      a published copy of one of the creator's lists (spots + categories only: never days, votes or notes).
--                     The creator writes it from the app; buyers only see it through nyc_paid_list().
-- nyc_list_purchases  one row per paid checkout. Written by api/pay.js (Stripe webhook) only.
--
-- Payments: Stripe Connect, a direct charge on the creator's account with Spotted In's fee as the application fee.
-- The fee is 5% (fee_bps 500), or 2% while the creator has Spotted In Plus (api/pay.js checks Plus at checkout).
-- To give one creator a special rate: update public.nyc_creators set fee_bps = 300 where user_id = '…';  (Plus still caps it at 2%.)

create table if not exists public.nyc_creators (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  stripe_acct text unique,
  ready       boolean not null default false,          -- Stripe says charges and payouts are on
  fee_bps     integer not null default 500 check (fee_bps between 0 and 3000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.nyc_paid_lists (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id     uuid references public.nyc_trips (id) on delete set null,
  slug        text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,59}$'),
  owner_name  text not null default '' check (char_length(owner_name) <= 60),
  title       text not null default '' check (char_length(title) <= 80),
  pitch       text not null default '' check (char_length(pitch) <= 400),
  cover       text not null default '' check (char_length(cover) <= 600),
  price_cents integer not null default 499 check (price_cents between 199 and 9900),
  currency    text not null default 'usd' check (currency in ('usd', 'cad', 'gbp', 'sgd', 'hkd', 'eur')),
  preview_n   integer not null default 3 check (preview_n between 0 and 10),
  live        boolean not null default false,
  -- data = { spots: [{id, name, cat, area, lat, lng, city, price, order, ev, photo, gid, url, note}], cats: [{id, name, color, emoji}] }
  data        jsonb not null default '{}'::jsonb,
  sales       integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists nyc_paid_lists_owner on public.nyc_paid_lists (owner);

create table if not exists public.nyc_list_purchases (
  id          uuid primary key default gen_random_uuid(),
  list_id     uuid not null references public.nyc_paid_lists (id) on delete cascade,
  buyer       uuid references auth.users (id) on delete set null,
  email       text not null default '',
  amount      integer not null,
  fee         integer not null default 0,
  currency    text not null default 'usd',
  session     text not null unique,                    -- Stripe Checkout session id
  status      text not null default 'paid' check (status in ('paid', 'refunded')),
  created_at  timestamptz not null default now()
);
create index if not exists nyc_list_purchases_buyer on public.nyc_list_purchases (buyer);
create index if not exists nyc_list_purchases_email on public.nyc_list_purchases (lower(email));
create index if not exists nyc_list_purchases_list on public.nyc_list_purchases (list_id);

alter table public.nyc_creators enable row level security;
alter table public.nyc_paid_lists enable row level security;
alter table public.nyc_list_purchases enable row level security;

drop policy if exists "Creators: read your own" on public.nyc_creators;
create policy "Creators: read your own" on public.nyc_creators
  for select to authenticated using (user_id = (select auth.uid()));

-- Creators manage their own paid lists directly. Everyone else goes through nyc_paid_list().
drop policy if exists "Paid lists: owner reads" on public.nyc_paid_lists;
create policy "Paid lists: owner reads" on public.nyc_paid_lists
  for select to authenticated using (owner = (select auth.uid()));
drop policy if exists "Paid lists: owner creates" on public.nyc_paid_lists;
create policy "Paid lists: owner creates" on public.nyc_paid_lists
  for insert to authenticated with check (owner = (select auth.uid()));
drop policy if exists "Paid lists: owner edits" on public.nyc_paid_lists;
create policy "Paid lists: owner edits" on public.nyc_paid_lists
  for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists "Paid lists: owner deletes" on public.nyc_paid_lists;
create policy "Paid lists: owner deletes" on public.nyc_paid_lists
  for delete to authenticated using (owner = (select auth.uid()) and sales = 0);

-- The sales count is the server's; a creator can't change it or the owner.
create or replace function public.nyc_paid_lists_guard() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then new.sales := 0; end if;
  else
    new.owner := old.owner;
    new.created_at := old.created_at;
    if auth.uid() is not null then new.sales := old.sales; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists nyc_paid_lists_guard on public.nyc_paid_lists;
create trigger nyc_paid_lists_guard before insert or update on public.nyc_paid_lists
  for each row execute function public.nyc_paid_lists_guard();

drop policy if exists "Purchases: buyer and seller read" on public.nyc_list_purchases;
create policy "Purchases: buyer and seller read" on public.nyc_list_purchases
  for select to authenticated using (
    buyer = (select auth.uid())
    or exists (select 1 from public.nyc_paid_lists l where l.id = list_id and l.owner = (select auth.uid())));

grant select on public.nyc_creators to authenticated;
grant select, insert, update, delete on public.nyc_paid_lists to authenticated;
grant select on public.nyc_list_purchases to authenticated;

-- Has the signed-in person bought this list? (By account, or by the email they paid with before signing in.)
create or replace function public.nyc_owns_list(l uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.nyc_list_purchases p
    where p.list_id = l and p.status = 'paid'
      and (p.buyer = auth.uid() or (p.email <> '' and lower(p.email) = lower(coalesce(auth.jwt() ->> 'email', '')))));
$$;

-- One paid list by its slug, for the public page and the app.
-- Anyone: title, pitch, price, creator, counts, the first preview_n spots, and the other spots' category and
-- rough position (about 1 km) so the map can show blurred pins. Owner and buyers: every spot.
create or replace function public.nyc_paid_list(p_slug text) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare l public.nyc_paid_lists; full boolean; spots jsonb; n integer;
begin
  select * into l from public.nyc_paid_lists where slug = lower(p_slug);
  if not found then return null; end if;
  full := l.owner = auth.uid() or public.nyc_owns_list(l.id);
  if not l.live and not full then return null; end if;
  spots := coalesce(l.data -> 'spots', '[]'::jsonb);
  n := jsonb_array_length(spots);
  return jsonb_build_object(
    'id', l.id, 'slug', l.slug, 'title', l.title, 'pitch', l.pitch, 'cover', l.cover, 'owner_name', l.owner_name,
    'price', l.price_cents, 'currency', l.currency, 'live', l.live, 'count', n, 'updated_at', l.updated_at,
    'mine', l.owner = auth.uid(), 'bought', full and l.owner is distinct from auth.uid(), 'full', full,
    'cats', coalesce(l.data -> 'cats', '[]'::jsonb),
    'cities', coalesce((select jsonb_agg(distinct s ->> 'city') from jsonb_array_elements(spots) s where s ? 'city'), '[]'::jsonb),
    'spots', case when full then spots else coalesce((select jsonb_agg(s order by i) from jsonb_array_elements(spots) with ordinality as t(s, i) where i <= l.preview_n), '[]'::jsonb) end,
    'locked', case when full then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object(
        'cat', s ->> 'cat', 'area', s ->> 'area', 'city', s ->> 'city',
        'lat', round((s ->> 'lat')::numeric, 2), 'lng', round((s ->> 'lng')::numeric, 2)) order by i)
      from jsonb_array_elements(spots) with ordinality as t(s, i) where i > l.preview_n and s ? 'lat'), '[]'::jsonb) end);
end $$;

-- Lists the signed-in person bought, for their Lists wallet (full spots).
create or replace function public.nyc_bought_lists() returns jsonb
  language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', l.id, 'slug', l.slug, 'title', l.title, 'pitch', l.pitch, 'cover', l.cover, 'owner_name', l.owner_name,
      'updated_at', l.updated_at, 'spots', coalesce(l.data -> 'spots', '[]'::jsonb), 'cats', coalesce(l.data -> 'cats', '[]'::jsonb))
    order by l.updated_at desc), '[]'::jsonb)
  from public.nyc_paid_lists l
  where public.nyc_owns_list(l.id) and l.owner is distinct from auth.uid();
$$;

-- A creator's live lists, for their public profile map's "Lists for sale" row.
create or replace function public.nyc_lists_for_sale(p_owner uuid) returns jsonb
  language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'title', title, 'cover', cover, 'price', price_cents,
      'currency', currency, 'count', jsonb_array_length(coalesce(data -> 'spots', '[]'::jsonb))) order by updated_at desc), '[]'::jsonb)
  from public.nyc_paid_lists where owner = p_owner and live;
$$;

revoke execute on function public.nyc_bought_lists() from public, anon;
grant execute on function public.nyc_paid_list(text) to anon, authenticated;
grant execute on function public.nyc_lists_for_sale(uuid) to anon, authenticated;
grant execute on function public.nyc_bought_lists() to authenticated;
grant execute on function public.nyc_owns_list(uuid) to authenticated;
