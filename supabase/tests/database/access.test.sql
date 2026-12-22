-- Proves the separation: what each person can and cannot see or do.
-- Run with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select no_plan();

-- People, created here so the test does not depend on the seed data.
create function pg_temp.person(p_n int) returns uuid language sql immutable as
  $$ select ('11111111-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid $$;
create function pg_temp.login(p_n int) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.person(p_n), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.logout() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
end $$;

insert into auth.users (id, phone, phone_confirmed_at)
select pg_temp.person(n), '9180000000' || lpad(n::text, 2, '0'), case when n <> 10 then now() end
from generate_series(1, 10) n;
-- 1 super admin, 2 operations, 3 support, 4 customer, 5 owner of A, 6 staff of A,
-- 7 owner of B, 8 owner of pending C, 9 another customer, 10 phone never confirmed
delete from admins; -- only inside this test, which is rolled back
insert into admins (phone, name, role) values
  ('918000000001', 'Super', 'super_admin'), ('918000000002', 'Ops', 'operations'), ('918000000003', 'Support', 'support');
insert into shops (id, slug, name, type, area, address, fssai_no, status) values
  ('22222222-0000-4000-8000-00000000000a', 'test-a', 'Shop A', 'bakery', 'Area', 'Address A', '11111111111111', 'approved'),
  ('22222222-0000-4000-8000-00000000000b', 'test-b', 'Shop B', 'cafe', 'Area', 'Address B', '22222222222222', 'approved'),
  ('22222222-0000-4000-8000-00000000000c', 'test-c', 'Shop C', 'cafe', 'Area', 'Address C', '33333333333333', 'pending');
insert into shop_terms (shop_id, commission_rate) select id, 30 from shops where slug like 'test-%';
insert into shop_members (shop_id, phone, name, role) values
  ('22222222-0000-4000-8000-00000000000a', '918000000005', 'Owner A', 'owner'),
  ('22222222-0000-4000-8000-00000000000a', '918000000006', 'Staff A', 'staff'),
  ('22222222-0000-4000-8000-00000000000a', '918000000010', 'Unconfirmed', 'owner'),
  ('22222222-0000-4000-8000-00000000000b', '918000000007', 'Owner B', 'owner'),
  ('22222222-0000-4000-8000-00000000000c', '918000000008', 'Owner C', 'owner');
insert into bag_types (id, shop_id, title, veg, menu_value, price) values
  ('33333333-0000-4000-8000-00000000000a', '22222222-0000-4000-8000-00000000000a', 'Bag A', true, 500, 200),
  ('33333333-0000-4000-8000-00000000000b', '22222222-0000-4000-8000-00000000000b', 'Bag B', true, 500, 200),
  ('33333333-0000-4000-8000-00000000000c', '22222222-0000-4000-8000-00000000000c', 'Bag C', true, 500, 200);

-- ------------------------------------------------ logging in
select pg_temp.login(5); select is(my_access() -> 'shops' -> 0 ->> 'role', 'owner', 'owner is connected to their shop by phone');
select pg_temp.login(6); select is(my_access() -> 'shops' -> 0 ->> 'role', 'staff', 'staff is connected to their shop by phone');
select pg_temp.login(7); select is(jsonb_array_length(my_access() -> 'shops'), 1, 'owner B gets only shop B');
select pg_temp.login(8); select lives_ok('select my_access()');
select pg_temp.login(1); select is(my_access() ->> 'admin_role', 'super_admin', 'super admin is recognised');
select pg_temp.login(2); select lives_ok('select my_access()');
select pg_temp.login(3); select lives_ok('select my_access()');
select pg_temp.login(4); select is(my_access() -> 'shops', '[]'::jsonb, 'a customer gets no shop');
select is(my_access() ->> 'admin_role', null, 'a customer gets no admin role');
select pg_temp.login(9); select lives_ok('select my_access()');
select pg_temp.login(10); select is(my_access(), null, 'an unconfirmed phone gets no access, even if it was invited');

-- ------------------------------------------------ listing bags
select pg_temp.login(6);
select lives_ok($$ select post_listing('33333333-0000-4000-8000-00000000000a', 5, now(), now() + interval '2 hours', true) $$, 'staff can list a bag');
select throws_ok($$ select post_listing('33333333-0000-4000-8000-00000000000b', 5, now(), now() + interval '2 hours', true) $$, 'P0001', null, 'staff A cannot list for shop B');
select throws_ok($$ select post_listing('33333333-0000-4000-8000-00000000000a', 5, now(), now() + interval '2 hours', false) $$, 'P0001', null, 'safety tick is required');
select pg_temp.login(7);
select lives_ok($$ select post_listing('33333333-0000-4000-8000-00000000000b', 5, now(), now() + interval '2 hours', true) $$, 'owner B can list');
select pg_temp.login(8);
select throws_ok($$ select post_listing('33333333-0000-4000-8000-00000000000c', 5, now(), now() + interval '2 hours', true) $$, 'P0001', null, 'a pending shop cannot list');

-- ------------------------------------------------ booking
select pg_temp.logout();
select is((select count(*)::int from listings where shop_id::text like '22222222%'), 2, 'visitors see bags on sale without logging in');
select is((select count(*)::int from shops where slug = 'test-c'), 0, 'visitors do not see a pending shop');
select throws_ok('select * from orders', '42501', null, 'visitors cannot read orders');
select throws_ok('select my_access()', '42501', null, 'visitors cannot call account functions');
select pg_temp.login(4);
select lives_ok($$ select book_listing((select id from listings where title = 'Bag A' and shop_id = '22222222-0000-4000-8000-00000000000a'), 2, 'Asha Test') $$, 'customer books at A');
select pg_temp.login(9);
select lives_ok($$ select book_listing((select id from listings where title = 'Bag B' and shop_id = '22222222-0000-4000-8000-00000000000b'), 1, 'Ravi Test') $$, 'another customer books at B');
select throws_ok($$ select book_listing((select id from listings where title = 'Bag A' and shop_id = '22222222-0000-4000-8000-00000000000a'), 4, 'Ravi') $$, 'P0001', null, 'cannot book more than is left');
select is((select count(*)::int from orders), 1, 'a customer sees only their own order');
select is((select count(*)::int from order_commissions), 0, 'a customer never sees the commission');
select throws_ok($$ update listings set price = 1 $$, '42501', null, 'nobody changes a listing price directly');
select throws_ok($$ insert into orders (shop_id) values ('22222222-0000-4000-8000-00000000000a') $$, '42501', null, 'nobody inserts orders directly');
select throws_ok($$ insert into admins (phone, name, role) values ('918000000009', 'x', 'super_admin') $$, '42501', null, 'nobody makes themselves an admin');
select throws_ok($$ insert into shop_members (shop_id, phone, name, role) values ('22222222-0000-4000-8000-00000000000a', '918000000009', 'x', 'owner') $$, '42501', null, 'nobody makes themselves an owner');

-- ------------------------------------------------ shop A against shop B
select pg_temp.login(5);
select results_eq('select distinct shop_name from orders', array['Shop A'], 'owner A sees only orders at A');
select is((select qty_left from listings where shop_id = '22222222-0000-4000-8000-00000000000a'), 3, 'booking took the stock');
select results_eq('select commission, shop_amount from order_commissions', $$ values (120, 280) $$, 'owner sees 30% commission on 400');
select is((select count(*)::int from bag_types where shop_id <> '22222222-0000-4000-8000-00000000000a'), 0, 'owner A sees no bag types of others');
select is((select count(*)::int from shop_members where shop_id <> '22222222-0000-4000-8000-00000000000a'), 0, 'owner A sees no team of others');
select is((select count(*)::int from profiles where id <> pg_temp.person(5)), 0, 'a shop cannot read customer phone numbers');
update listings set paused = true where shop_id = '22222222-0000-4000-8000-00000000000b';
select is((select paused from listings where shop_id = '22222222-0000-4000-8000-00000000000b'), false, 'owner A cannot pause a bag at B');
update bag_types set price = 19 where shop_id = '22222222-0000-4000-8000-00000000000b';
select throws_ok($$ insert into bag_types (shop_id, title, description, veg, menu_value, price) values ('22222222-0000-4000-8000-00000000000b', 'Fake', '', true, 500, 100) $$, '42501', null, 'owner A cannot add a bag type to B');
select throws_ok($$ select add_shop_member('22222222-0000-4000-8000-00000000000b', '918000000005', 'Me', 'owner') $$, 'P0001', null, 'owner A cannot join shop B');
select throws_ok($$ select save_bank_details('22222222-0000-4000-8000-00000000000b', 'ABCDE1234F', 'Me', '123456789', 'TEST0000001') $$, 'P0001', null, 'owner A cannot change bank details of B');
reset role;
select is((select price from bag_types where id = '33333333-0000-4000-8000-00000000000b'), 200, 'price at B did not change');
create temp table o as select id, shop_id, pickup_code from orders; grant select on o to authenticated;
select pg_temp.login(5);
select throws_ok($$ select mark_picked_up(id, pickup_code) from o where shop_id = '22222222-0000-4000-8000-00000000000b' $$, 'P0001', null, 'owner A cannot close an order at B');

-- ------------------------------------------------ owner against staff
select lives_ok($$ select save_bank_details('22222222-0000-4000-8000-00000000000a', 'ABCDE1234F', 'Shop A', '123456789', 'TEST0000001') $$, 'owner saves bank details');
select pg_temp.login(6);
select is((select count(*)::int from shop_bank_details), 0, 'staff cannot see bank details');
select is((select count(*)::int from order_commissions), 0, 'staff cannot see earnings');
select throws_ok($$ select add_shop_member('22222222-0000-4000-8000-00000000000a', '918000000009', 'Friend', 'staff') $$, 'P0001', null, 'staff cannot add people');
update bag_types set price = 19;
select is((select price from bag_types), 200, 'staff cannot change prices');
select throws_ok($$ select mark_picked_up(id, 'xxxx') from o where shop_id = '22222222-0000-4000-8000-00000000000a' $$, 'P0001', null, 'a wrong code is refused');
select lives_ok($$ select mark_picked_up(id, pickup_code) from o where shop_id = '22222222-0000-4000-8000-00000000000a' $$, 'staff completes a pickup');
select throws_ok($$ select mark_picked_up(id, pickup_code) from o where shop_id = '22222222-0000-4000-8000-00000000000a' $$, 'P0001', null, 'a code works only once');

-- ------------------------------------------------ admin levels
select pg_temp.login(3);
select is((select count(*)::int from orders where shop_id::text like '22222222%'), 2, 'support sees orders at every shop');
select is((select count(*)::int from shop_bank_details), 0, 'support cannot see bank details');
select throws_ok($$ select admin_set_shop_status('22222222-0000-4000-8000-00000000000a', 'suspended', 'test') $$, 'P0001', null, 'support cannot suspend a shop');
select lives_ok($$ select admin_cancel_order(id, 'shop closed early') from o where shop_id = '22222222-0000-4000-8000-00000000000b' $$, 'support cancels an order');
select pg_temp.login(2);
select is((select count(*)::int from shop_bank_details where shop_id::text like '22222222%'), 1, 'operations sees bank details');
select throws_ok($$ select admin_set_shop_status('22222222-0000-4000-8000-00000000000c', 'approved', '') $$, 'P0001', null, 'no approval before bank details');
select throws_ok($$ select admin_set_commission('22222222-0000-4000-8000-00000000000a', 0) $$, 'P0001', null, 'operations cannot change commission');
select throws_ok($$ select admin_add_admin('918000000009', 'Friend', 'super_admin') $$, 'P0001', null, 'operations cannot add admins');
select throws_ok($$ select post_listing('33333333-0000-4000-8000-00000000000a', 1, now(), now() + interval '1 hour', true) $$, 'P0001', null, 'an admin cannot list bags for a shop');
select lives_ok($$ select admin_set_shop_status('22222222-0000-4000-8000-00000000000a', 'suspended', 'licence expired') $$, 'operations suspends a shop');
select is((select count(*)::int from admin_log), 0, 'operations cannot read the log');
select pg_temp.logout();
select is((select count(*)::int from listings where shop_id = '22222222-0000-4000-8000-00000000000a'), 0, 'a suspended shop disappears from the site');
select pg_temp.login(1);
select lives_ok($$ select admin_set_commission('22222222-0000-4000-8000-00000000000a', 25) $$, 'super admin changes commission');
select throws_ok($$ select admin_remove_admin(id) from admins where role = 'super_admin' and phone = '918000000001' $$, 'P0001', null, 'the last super admin cannot be removed');
select ok((select count(*) from admin_log where shop_id::text like '22222222%') = 3, 'every admin change is in the log');
select throws_ok('delete from admin_log', '42501', null, 'nobody can erase the log');
select pg_temp.login(4);
select throws_ok($$ select admin_create_shop('x shop', 'cafe', 'Area', 'Address', '12345678901234', 'x', '918000000004') $$, 'P0001', null, 'a customer cannot call admin functions');

-- ------------------------------------------------ cancelling and missed pickups
reset role;
select is((select qty_left from listings where shop_id = '22222222-0000-4000-8000-00000000000b'), 5, 'cancelling put the bag back on sale');
insert into orders (shop_id, listing_id, customer_id, customer_first_name, shop_name, title, qty, unit_price, pickup_code, pickup_from, pickup_till)
select shop_id, id, pg_temp.person(4), 'Asha', 'Shop B', title, 1, price, '0000', now() - interval '5 hours', now() - interval '2 hours'
from listings where shop_id = '22222222-0000-4000-8000-00000000000b';
select ok(private.close_missed_pickups() >= 1, 'a missed pickup is closed');
select is((select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity), 0, 'every public table has row-level security');

select * from finish();
rollback;
