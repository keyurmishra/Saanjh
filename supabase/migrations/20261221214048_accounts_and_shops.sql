-- Saanjh: shops, roles, bags, orders and admin team.
--
-- Rules this file enforces inside the database, whatever the app does:
--   * every shop row carries shop_id, and a member only ever sees their own shops
--   * owners manage prices, staff and bank details; staff list bags and check codes
--   * admins have three levels, and every admin change is written to admin_log
--   * the browser never writes stock, order status or roles directly. Those go
--     through the functions below, which check who is calling.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

-- Supabase may grant new objects to the API roles by default. Start closed.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public;

-- ---------------------------------------------------------------- tables

-- Phones are stored the way Supabase Auth stores them: digits with the country
-- code and no plus sign, for example 919876543210.
create domain public.phone_number as text check (value ~ '^[1-9][0-9]{9,14}$');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  phone public.phone_number not null,
  name text check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.admins (
  id uuid primary key default gen_random_uuid(),
  phone public.phone_number not null unique,
  name text not null check (char_length(name) between 1 and 80),
  role text not null check (role in ('super_admin', 'operations', 'support')),
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index admins_user_id_idx on public.admins (user_id);

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 80),
  type text not null check (type in ('bakery', 'cafe', 'restaurant', 'other')),
  area text not null check (char_length(area) between 2 and 80),
  address text not null check (char_length(address) between 5 and 300),
  fssai_no text not null check (fssai_no ~ '^[0-9]{14}$'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'suspended')),
  created_at timestamptz not null default now()
);

-- A person can belong to many shops (branches). Added by phone number, then
-- connected to the account the first time that phone logs in.
create table public.shop_members (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  phone public.phone_number not null,
  name text not null check (char_length(name) between 1 and 80),
  role text not null check (role in ('owner', 'staff')),
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (shop_id, phone)
);
create index shop_members_user_id_idx on public.shop_members (user_id);
create index shop_members_phone_idx on public.shop_members (phone);

create table public.shop_bank_details (
  shop_id uuid primary key references public.shops (id) on delete cascade,
  pan text not null check (pan ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'),
  account_name text not null check (char_length(account_name) between 2 and 120),
  account_number text not null check (account_number ~ '^[0-9]{9,18}$'),
  ifsc text not null check (ifsc ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  updated_at timestamptz not null default now(),
  -- cleared whenever the owner changes anything, so the team checks again
  verified_at timestamptz
);

create table public.shop_terms (
  shop_id uuid primary key references public.shops (id) on delete cascade,
  commission_rate numeric(4, 2) not null default 0 check (commission_rate between 0 and 50)
);

-- What a shop sells and at what price. Owners set these, staff only pick one.
create table public.bag_types (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 80),
  description text not null default '' check (char_length(description) <= 400),
  veg boolean not null,
  -- one of the pictures in public/images/food, until shops can upload their own
  photo text check (photo in ('croissant', 'loaf', 'painchoc', 'spread', 'tarts', 'tying')),
  menu_value integer not null check (menu_value between 50 and 20000),
  price integer not null check (price >= 19),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint price_at_least_30_percent_off check (price * 10 <= menu_value * 7)
);
create index bag_types_shop_id_idx on public.bag_types (shop_id);

-- One evening's stock. Title and price are copied, so a later price change
-- never rewrites what is already on sale.
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  bag_type_id uuid references public.bag_types (id) on delete set null,
  title text not null,
  description text not null,
  veg boolean not null,
  photo text,
  menu_value integer not null,
  price integer not null,
  qty_total integer not null check (qty_total between 1 and 50),
  qty_left integer not null check (qty_left >= 0),
  pickup_from timestamptz not null,
  pickup_till timestamptz not null,
  paused boolean not null default false,
  created_at timestamptz not null default now(),
  check (qty_left <= qty_total),
  check (pickup_till > pickup_from)
);
create index listings_shop_id_idx on public.listings (shop_id, pickup_till desc);
create index listings_bag_type_id_idx on public.listings (bag_type_id);
create index listings_pickup_till_idx on public.listings (pickup_till);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete restrict,
  listing_id uuid not null references public.listings (id) on delete restrict,
  customer_id uuid references auth.users (id) on delete set null,
  customer_first_name text not null,
  shop_name text not null,
  title text not null,
  qty integer not null check (qty >= 1),
  unit_price integer not null check (unit_price >= 0),
  total integer generated always as (qty * unit_price) stored,
  pickup_code text not null check (pickup_code ~ '^[0-9]{4}$'),
  pickup_from timestamptz not null,
  pickup_till timestamptz not null,
  status text not null default 'reserved'
    check (status in ('reserved', 'picked_up', 'no_show', 'cancelled')),
  cancelled_by text check (cancelled_by in ('customer', 'support')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index orders_shop_id_idx on public.orders (shop_id, created_at desc);
create index orders_customer_id_idx on public.orders (customer_id, created_at desc);
create index orders_listing_id_idx on public.orders (listing_id);
create index orders_waiting_idx on public.orders (pickup_till) where status = 'reserved';
create unique index orders_active_code_idx on public.orders (shop_id, pickup_code) where status = 'reserved';

-- Kept apart from orders so customers and staff never see the commission.
create table public.order_commissions (
  order_id uuid primary key references public.orders (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  commission_rate numeric(4, 2) not null,
  commission integer not null,
  shop_amount integer not null
);
create index order_commissions_shop_id_idx on public.order_commissions (shop_id);

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete restrict,
  period_start date not null,
  period_end date not null,
  amount integer not null check (amount > 0),
  reference text not null check (char_length(reference) between 3 and 80),
  created_at timestamptz not null default now(),
  check (period_end >= period_start)
);
create index payouts_shop_id_idx on public.payouts (shop_id, period_end desc);

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_id uuid references auth.users (id) on delete set null,
  message text not null check (char_length(message) between 5 and 1000),
  resolution text check (char_length(resolution) between 2 and 1000),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index complaints_shop_id_idx on public.complaints (shop_id);
create index complaints_customer_id_idx on public.complaints (customer_id);

create table public.admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid references public.admins (id) on delete set null,
  admin_name text not null,
  action text not null,
  shop_id uuid references public.shops (id) on delete set null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index admin_log_admin_id_idx on public.admin_log (admin_id);
create index admin_log_shop_id_idx on public.admin_log (shop_id);

-- ---------------------------------------------------------------- who is calling

create function private.my_shop_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select shop_id from public.shop_members where user_id = (select auth.uid())
$$;

create function private.my_owned_shop_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select shop_id from public.shop_members where user_id = (select auth.uid()) and role = 'owner'
$$;

create function private.admin_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.admins where user_id = (select auth.uid())
$$;

grant execute on function private.my_shop_ids(), private.my_owned_shop_ids(), private.admin_role()
  to authenticated;

-- ---------------------------------------------------------------- row-level security

alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.shops enable row level security;
alter table public.shop_members enable row level security;
alter table public.shop_bank_details enable row level security;
alter table public.shop_terms enable row level security;
alter table public.bag_types enable row level security;
alter table public.listings enable row level security;
alter table public.orders enable row level security;
alter table public.order_commissions enable row level security;
alter table public.payouts enable row level security;
alter table public.complaints enable row level security;
alter table public.admin_log enable row level security;

revoke all on all tables in schema public from anon, authenticated;

grant select on public.shops, public.listings to anon, authenticated;
grant select on
  public.profiles, public.admins, public.shop_members, public.shop_bank_details, public.shop_terms,
  public.bag_types, public.orders, public.order_commissions, public.payouts, public.complaints,
  public.admin_log
  to authenticated;
-- The only direct writes. Everything else goes through a function.
grant insert (shop_id, title, description, veg, photo, menu_value, price) on public.bag_types to authenticated;
grant update (title, description, veg, photo, menu_value, price, active) on public.bag_types to authenticated;
grant update (paused, qty_left) on public.listings to authenticated;

create policy "own profile, or any admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.admin_role()) is not null);

create policy "own admin row, or super admin" on public.admins for select to authenticated
  using (user_id = (select auth.uid()) or (select private.admin_role()) = 'super_admin');

create policy "visitors see approved shops" on public.shops for select to anon
  using (status = 'approved');
create policy "approved shops, own shops, or any admin" on public.shops for select to authenticated
  using (status = 'approved'
    or id in (select private.my_shop_ids())
    or (select private.admin_role()) is not null);

create policy "own membership, own shop's team, or operations" on public.shop_members for select to authenticated
  using (user_id = (select auth.uid())
    or shop_id in (select private.my_owned_shop_ids())
    or (select private.admin_role()) in ('super_admin', 'operations'));

create policy "owner, or operations" on public.shop_bank_details for select to authenticated
  using (shop_id in (select private.my_owned_shop_ids())
    or (select private.admin_role()) in ('super_admin', 'operations'));

create policy "owner, or operations" on public.shop_terms for select to authenticated
  using (shop_id in (select private.my_owned_shop_ids())
    or (select private.admin_role()) in ('super_admin', 'operations'));

create policy "own shop's bag types, or any admin" on public.bag_types for select to authenticated
  using (shop_id in (select private.my_shop_ids()) or (select private.admin_role()) is not null);
create policy "owner adds bag types" on public.bag_types for insert to authenticated
  with check (shop_id in (select private.my_owned_shop_ids()));
create policy "owner edits bag types" on public.bag_types for update to authenticated
  using (shop_id in (select private.my_owned_shop_ids()))
  with check (shop_id in (select private.my_owned_shop_ids()));

create policy "visitors see bags on sale" on public.listings for select to anon
  using (not paused and pickup_till > now()
    and shop_id in (select id from public.shops where status = 'approved'));
create policy "bags on sale, own shop's bags, or any admin" on public.listings for select to authenticated
  using ((not paused and pickup_till > now()
      and shop_id in (select id from public.shops where status = 'approved'))
    or shop_id in (select private.my_shop_ids())
    or (select private.admin_role()) is not null);
create policy "own shop pauses or changes stock" on public.listings for update to authenticated
  using (shop_id in (select private.my_shop_ids()))
  with check (shop_id in (select private.my_shop_ids()));

create policy "own orders, own shop's orders, or any admin" on public.orders for select to authenticated
  using (customer_id = (select auth.uid())
    or shop_id in (select private.my_shop_ids())
    or (select private.admin_role()) is not null);

create policy "owner, or operations" on public.order_commissions for select to authenticated
  using (shop_id in (select private.my_owned_shop_ids())
    or (select private.admin_role()) in ('super_admin', 'operations'));

create policy "owner, or super admin" on public.payouts for select to authenticated
  using (shop_id in (select private.my_owned_shop_ids())
    or (select private.admin_role()) = 'super_admin');

create policy "own complaint, shop owner, or any admin" on public.complaints for select to authenticated
  using (customer_id = (select auth.uid())
    or shop_id in (select private.my_owned_shop_ids())
    or (select private.admin_role()) is not null);

create policy "super admin reads the log" on public.admin_log for select to authenticated
  using ((select private.admin_role()) = 'super_admin');

-- ---------------------------------------------------------------- helpers for the functions

-- The caller's phone, only if they proved it with an OTP.
create function private.my_verified_phone() returns text
language sql stable security definer set search_path = '' as $$
  select phone from auth.users
  where id = (select auth.uid()) and phone_confirmed_at is not null and phone <> ''
$$;

create function private.require_shop_role(p_shop_id uuid, p_owner_only boolean default false) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.shop_members
    where shop_id = p_shop_id and user_id = (select auth.uid())
      and (role = 'owner' or not p_owner_only)
  ) then
    raise exception 'You do not have access to do this for this shop.' using errcode = 'P0001';
  end if;
end $$;

create function private.require_admin(p_roles text[]) returns public.admins
language plpgsql stable security definer set search_path = '' as $$
declare v_admin public.admins;
begin
  select * into v_admin from public.admins
  where user_id = (select auth.uid()) and role = any (p_roles);
  if not found then
    raise exception 'Your admin role does not allow this.' using errcode = 'P0001';
  end if;
  return v_admin;
end $$;

create function private.log_admin(p_admin public.admins, p_action text, p_shop_id uuid, p_details jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.admin_log (admin_id, admin_name, action, shop_id, details)
  values (p_admin.id, p_admin.name, p_action, p_shop_id, coalesce(p_details, '{}'))
$$;

-- Closes a waiting order and puts its food back on sale. Returns false if it was already closed.
create function private.cancel_order(p_order_id uuid, p_by text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  update public.orders set status = 'cancelled', cancelled_by = p_by, closed_at = now()
  where id = p_order_id and status = 'reserved' returning * into v_order;
  if not found then return false; end if;
  update public.listings set qty_left = least(qty_total, qty_left + v_order.qty)
  where id = v_order.listing_id;
  return true;
end $$;

-- Marks bookings nobody collected, an hour after the pickup window ends.
create function private.close_missed_pickups() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  update public.orders set status = 'no_show', closed_at = now()
  where status = 'reserved' and pickup_till < now() - interval '1 hour';
  get diagnostics v_count = row_count;
  return v_count;
end $$;

-- ---------------------------------------------------------------- everyone

-- Called after login. Connects shop and admin access that was granted to this
-- phone number, and returns what this person can open.
create function public.my_access() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_phone text := private.my_verified_phone();
begin
  if v_uid is null or v_phone is null then return null; end if;

  insert into public.profiles (id, phone) values (v_uid, v_phone)
  on conflict (id) do update set phone = excluded.phone where profiles.phone <> excluded.phone;
  update public.shop_members set user_id = v_uid where phone = v_phone and user_id is distinct from v_uid;
  update public.admins set user_id = v_uid where phone = v_phone and user_id is distinct from v_uid;

  return jsonb_build_object(
    'phone', v_phone,
    'name', (select name from public.profiles where id = v_uid),
    'admin_role', private.admin_role(),
    'shops', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'area', s.area, 'status', s.status, 'role', m.role) order by s.name, s.area)
      from public.shop_members m join public.shops s on s.id = m.shop_id
      where m.user_id = v_uid), '[]'));
end $$;

-- ---------------------------------------------------------------- customers

create function public.book_listing(p_listing_id uuid, p_qty integer, p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_phone text := private.my_verified_phone();
  v_name text := btrim(coalesce(p_name, ''));
  v_listing public.listings;
  v_order_id uuid;
  v_rate numeric;
  v_total integer;
begin
  if v_uid is null or v_phone is null then
    raise exception 'Please log in with your phone number to reserve.' using errcode = 'P0001';
  end if;
  if char_length(v_name) not between 1 and 80 then
    raise exception 'Please enter your name.' using errcode = 'P0001';
  end if;
  if p_qty is null or p_qty < 1 then
    raise exception 'Choose at least 1.' using errcode = 'P0001';
  end if;

  -- One atomic step: two people can never take the last bag.
  update public.listings l set qty_left = l.qty_left - p_qty
  where l.id = p_listing_id and l.qty_left >= p_qty and not l.paused and l.pickup_till > now()
    and exists (select 1 from public.shops s where s.id = l.shop_id and s.status = 'approved')
  returning l.* into v_listing;
  if not found then
    raise exception 'Sorry, this just sold out or ended.' using errcode = 'P0001';
  end if;

  insert into public.profiles (id, phone, name) values (v_uid, v_phone, v_name)
  on conflict (id) do update set name = excluded.name;

  for attempt in 1..50 loop
    begin
      insert into public.orders (shop_id, listing_id, customer_id, customer_first_name, shop_name, title,
        qty, unit_price, pickup_code, pickup_from, pickup_till)
      select v_listing.shop_id, v_listing.id, v_uid, split_part(v_name, ' ', 1), s.name, v_listing.title,
        p_qty, v_listing.price, lpad(floor(random() * 10000)::int::text, 4, '0'),
        v_listing.pickup_from, v_listing.pickup_till
      from public.shops s where s.id = v_listing.shop_id
      returning id, total into v_order_id, v_total;
      exit;
    exception when unique_violation then
      -- another waiting order at this shop has the same code: try a new one
    end;
  end loop;
  if v_order_id is null then
    raise exception 'Could not make a pickup code. Please try again.' using errcode = 'P0001';
  end if;

  select commission_rate into strict v_rate from public.shop_terms where shop_id = v_listing.shop_id;
  insert into public.order_commissions (order_id, shop_id, commission_rate, commission, shop_amount)
  values (v_order_id, v_listing.shop_id, v_rate,
    round(v_total * v_rate / 100), v_total - round(v_total * v_rate / 100));
  return v_order_id;
end $$;

create function public.cancel_my_order(p_order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.orders
      where id = p_order_id and customer_id = auth.uid() and pickup_till > now())
    or not private.cancel_order(p_order_id, 'customer') then
    raise exception 'This order can no longer be cancelled.' using errcode = 'P0001';
  end if;
end $$;

create function public.raise_complaint(p_order_id uuid, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_shop_id uuid;
begin
  select shop_id into v_shop_id from public.orders where id = p_order_id and customer_id = auth.uid();
  if not found then
    raise exception 'We could not find that order.' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_message, ''))) not between 5 and 1000 then
    raise exception 'Please tell us what went wrong in a few words.' using errcode = 'P0001';
  end if;
  insert into public.complaints (order_id, shop_id, customer_id, message)
  values (p_order_id, v_shop_id, auth.uid(), btrim(p_message))
  on conflict (order_id) do nothing;
  if not found then
    raise exception 'You already told us about this order.' using errcode = 'P0001';
  end if;
end $$;

-- ---------------------------------------------------------------- shop team

create function public.post_listing(
  p_bag_type_id uuid, p_qty integer, p_pickup_from timestamptz, p_pickup_till timestamptz, p_food_is_safe boolean
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_type public.bag_types;
  v_from timestamptz := greatest(p_pickup_from, now());
  v_id uuid;
begin
  select * into v_type from public.bag_types where id = p_bag_type_id and active;
  if not found then
    raise exception 'Choose a bag to list.' using errcode = 'P0001';
  end if;
  perform private.require_shop_role(v_type.shop_id);
  if not exists (select 1 from public.shops where id = v_type.shop_id and status = 'approved') then
    raise exception 'This shop cannot sell until the Saanjh team approves it.' using errcode = 'P0001';
  end if;
  if p_food_is_safe is not true then
    raise exception 'Please confirm the food is fresh and safe to eat.' using errcode = 'P0001';
  end if;
  if p_qty is null or p_qty not between 1 and 50 then
    raise exception 'List between 1 and 50 bags.' using errcode = 'P0001';
  end if;
  if v_from is null or p_pickup_till is null
    or p_pickup_till < v_from + interval '15 minutes' or p_pickup_till > v_from + interval '8 hours'
    or v_from > now() + interval '24 hours' then
    raise exception 'The pickup window must be 15 minutes to 8 hours long and start within a day.' using errcode = 'P0001';
  end if;
  insert into public.listings (shop_id, bag_type_id, title, description, veg, photo, menu_value, price,
    qty_total, qty_left, pickup_from, pickup_till)
  values (v_type.shop_id, v_type.id, v_type.title, v_type.description, v_type.veg, v_type.photo, v_type.menu_value, v_type.price,
    p_qty, p_qty, v_from, p_pickup_till)
  returning id into v_id;
  return v_id;
end $$;

create function public.mark_picked_up(p_order_id uuid, p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order_id;
  perform private.require_shop_role(v_order.shop_id);
  update public.orders set status = 'picked_up', closed_at = now()
  where id = p_order_id and status = 'reserved' and pickup_code = p_code;
  if not found then
    raise exception 'That code does not match a waiting order.' using errcode = 'P0001';
  end if;
end $$;

create function public.mark_not_collected(p_order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order_id;
  perform private.require_shop_role(v_order.shop_id);
  update public.orders set status = 'no_show', closed_at = now()
  where id = p_order_id and status = 'reserved' and pickup_till < now();
  if not found then
    raise exception 'You can mark this after the pickup time ends.' using errcode = 'P0001';
  end if;
end $$;

create function public.add_shop_member(p_shop_id uuid, p_phone text, p_name text, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_shop_role(p_shop_id, true);
  insert into public.shop_members (shop_id, phone, name, role)
  values (p_shop_id, p_phone, btrim(p_name), p_role) on conflict (shop_id, phone) do nothing;
  if not found then
    raise exception 'That phone number is already on this team.' using errcode = 'P0001';
  end if;
end $$;

create function public.remove_shop_member(p_member_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_member public.shop_members;
begin
  select * into v_member from public.shop_members where id = p_member_id;
  perform private.require_shop_role(v_member.shop_id, true);
  perform 1 from public.shops where id = v_member.shop_id for update;
  if v_member.role = 'owner' and not exists (
    select 1 from public.shop_members
    where shop_id = v_member.shop_id and role = 'owner' and id <> p_member_id
  ) then
    raise exception 'A shop needs at least one owner.' using errcode = 'P0001';
  end if;
  delete from public.shop_members where id = p_member_id;
end $$;

create function public.save_bank_details(
  p_shop_id uuid, p_pan text, p_account_name text, p_account_number text, p_ifsc text
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_shop_role(p_shop_id, true);
  insert into public.shop_bank_details (shop_id, pan, account_name, account_number, ifsc)
  values (p_shop_id, p_pan, btrim(p_account_name), p_account_number, p_ifsc)
  on conflict (shop_id) do update set pan = excluded.pan, account_name = excluded.account_name,
    account_number = excluded.account_number, ifsc = excluded.ifsc, updated_at = now(), verified_at = null;
end $$;

-- ---------------------------------------------------------------- admin team

create function public.admin_create_shop(
  p_name text, p_type text, p_area text, p_address text, p_fssai_no text, p_owner_name text, p_owner_phone text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_admin public.admins := private.require_admin(array['super_admin', 'operations']);
  v_base text := btrim(regexp_replace(lower(p_name || '-' || p_area), '[^a-z0-9]+', '-', 'g'), '-');
  v_slug text;
  v_id uuid;
begin
  if v_base = '' then v_base := 'shop'; end if;
  v_slug := v_base;
  while exists (select 1 from public.shops where slug = v_slug) loop
    v_slug := v_base || '-' || substr(gen_random_uuid()::text, 1, 4);
  end loop;
  insert into public.shops (slug, name, type, area, address, fssai_no)
  values (v_slug, btrim(p_name), p_type, btrim(p_area), btrim(p_address), p_fssai_no) returning id into v_id;
  insert into public.shop_terms (shop_id) values (v_id);
  insert into public.shop_members (shop_id, phone, name, role)
  values (v_id, p_owner_phone, btrim(p_owner_name), 'owner');
  perform private.log_admin(v_admin, 'shop_created', v_id, jsonb_build_object('name', p_name));
  return v_id;
end $$;

create function public.admin_set_shop_status(p_shop_id uuid, p_status text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin public.admins := private.require_admin(array['super_admin', 'operations']);
begin
  if p_status not in ('approved', 'suspended') then
    raise exception 'Choose approve or suspend.' using errcode = 'P0001';
  end if;
  if p_status = 'suspended' and char_length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Please write why this shop is being suspended.' using errcode = 'P0001';
  end if;
  if p_status = 'approved' then
    update public.shop_bank_details set verified_at = now() where shop_id = p_shop_id;
    if not found then
      raise exception 'The owner has to add PAN and bank details before you can approve.' using errcode = 'P0001';
    end if;
  end if;
  update public.shops set status = p_status where id = p_shop_id;
  perform private.log_admin(v_admin, 'shop_' || p_status, p_shop_id,
    jsonb_strip_nulls(jsonb_build_object('reason', nullif(btrim(p_reason), ''))));
end $$;

create function public.admin_set_commission(p_shop_id uuid, p_rate numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_admin public.admins := private.require_admin(array['super_admin']);
  v_old numeric;
begin
  if p_rate is null or p_rate not between 0 and 50 then
    raise exception 'Commission must be between 0 and 50 percent.' using errcode = 'P0001';
  end if;
  select commission_rate into strict v_old from public.shop_terms where shop_id = p_shop_id for update;
  update public.shop_terms set commission_rate = p_rate where shop_id = p_shop_id;
  perform private.log_admin(v_admin, 'commission_changed', p_shop_id, jsonb_build_object('from', v_old, 'to', p_rate));
end $$;

create function public.admin_record_payout(
  p_shop_id uuid, p_start date, p_end date, p_amount integer, p_reference text
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin public.admins := private.require_admin(array['super_admin']);
begin
  insert into public.payouts (shop_id, period_start, period_end, amount, reference)
  values (p_shop_id, p_start, p_end, p_amount, btrim(p_reference));
  perform private.log_admin(v_admin, 'payout_recorded', p_shop_id,
    jsonb_build_object('amount', p_amount, 'reference', p_reference));
end $$;

create function public.admin_add_admin(p_phone text, p_name text, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin public.admins := private.require_admin(array['super_admin']);
begin
  insert into public.admins (phone, name, role) values (p_phone, btrim(p_name), p_role)
  on conflict (phone) do nothing;
  if not found then
    raise exception 'That phone number is already an admin.' using errcode = 'P0001';
  end if;
  perform private.log_admin(v_admin, 'admin_added', null, jsonb_build_object('name', p_name, 'role', p_role));
end $$;

create function public.admin_remove_admin(p_admin_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_admin public.admins := private.require_admin(array['super_admin']);
  v_target public.admins;
begin
  -- lock every super admin row, so two of them cannot remove each other at once
  perform 1 from public.admins where role = 'super_admin' order by id for update;
  select * into v_target from public.admins where id = p_admin_id;
  if not found then return; end if;
  if v_target.role = 'super_admin'
    and (select count(*) from public.admins where role = 'super_admin') = 1 then
    raise exception 'There must always be one super admin.' using errcode = 'P0001';
  end if;
  perform private.log_admin(v_admin, 'admin_removed', null,
    jsonb_build_object('name', v_target.name, 'role', v_target.role));
  delete from public.admins where id = p_admin_id;
end $$;

create function public.admin_cancel_order(p_order_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_admin public.admins := private.require_admin(array['super_admin', 'support']);
  v_shop_id uuid;
begin
  if char_length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Please write why you are cancelling.' using errcode = 'P0001';
  end if;
  select shop_id into v_shop_id from public.orders where id = p_order_id;
  if not private.cancel_order(p_order_id, 'support') then
    raise exception 'Only a waiting order can be cancelled.' using errcode = 'P0001';
  end if;
  perform private.log_admin(v_admin, 'order_cancelled', v_shop_id,
    jsonb_build_object('order', p_order_id, 'reason', btrim(p_reason)));
end $$;

create function public.admin_resolve_complaint(p_complaint_id uuid, p_resolution text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_admin public.admins := private.require_admin(array['super_admin', 'support']);
  v_shop_id uuid;
begin
  if char_length(btrim(coalesce(p_resolution, ''))) < 2 then
    raise exception 'Please write how this was settled.' using errcode = 'P0001';
  end if;
  update public.complaints set resolution = btrim(p_resolution), resolved_at = now()
  where id = p_complaint_id and resolved_at is null returning shop_id into v_shop_id;
  if not found then
    raise exception 'This complaint is already settled.' using errcode = 'P0001';
  end if;
  perform private.log_admin(v_admin, 'complaint_resolved', v_shop_id, jsonb_build_object('complaint', p_complaint_id));
end $$;

-- Functions are closed by default. Signed-in people may call these; each one checks its caller.
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.my_access(), public.book_listing(uuid, integer, text), public.cancel_my_order(uuid),
  public.raise_complaint(uuid, text), public.post_listing(uuid, integer, timestamptz, timestamptz, boolean),
  public.mark_picked_up(uuid, text), public.mark_not_collected(uuid),
  public.add_shop_member(uuid, text, text, text), public.remove_shop_member(uuid),
  public.save_bank_details(uuid, text, text, text, text),
  public.admin_create_shop(text, text, text, text, text, text, text),
  public.admin_set_shop_status(uuid, text, text), public.admin_set_commission(uuid, numeric),
  public.admin_record_payout(uuid, date, date, integer, text), public.admin_add_admin(text, text, text),
  public.admin_remove_admin(uuid), public.admin_cancel_order(uuid, text),
  public.admin_resolve_complaint(uuid, text)
  to authenticated;
revoke execute on all functions in schema private from public;
