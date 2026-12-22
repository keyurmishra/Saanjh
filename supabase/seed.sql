-- Test data for local development only. Never run this on the live database.
-- Log in with any of these phones and the code 123456 (see auth.sms in config.jsonc):
--   90000 00001  super admin        90000 00005  owner of Sharma Bakery (2 branches)
--   90000 00002  operations         90000 00006  staff at Sharma Bakery, Malviya Nagar
--   90000 00003  support            90000 00007  owner of Green Cafe
--   90000 00004  customer           90000 00008  owner of a shop waiting for approval
insert into public.admins (phone, name, role) values
  ('919000000001', 'Test Founder', 'super_admin'),
  ('919000000002', 'Test Operations', 'operations'),
  ('919000000003', 'Test Support', 'support');

insert into public.shops (id, slug, name, type, area, address, fssai_no, status) values
  ('00000000-0000-4000-8000-00000000000a', 'sharma-bakery-malviya-nagar', 'Sharma Bakery', 'bakery', 'Malviya Nagar', '12 Test Market, Malviya Nagar', '10000000000001', 'approved'),
  ('00000000-0000-4000-8000-00000000000b', 'sharma-bakery-saket', 'Sharma Bakery', 'bakery', 'Saket', '4 Test Lane, Saket', '10000000000002', 'approved'),
  ('00000000-0000-4000-8000-00000000000c', 'green-cafe-malviya-nagar', 'Green Cafe', 'cafe', 'Malviya Nagar', '7 Test Road, Malviya Nagar', '10000000000003', 'approved'),
  ('00000000-0000-4000-8000-00000000000d', 'new-dhaba-hauz-khas', 'New Dhaba', 'restaurant', 'Hauz Khas', '9 Test Street, Hauz Khas', '10000000000004', 'pending');
insert into public.shop_terms (shop_id) select id from public.shops;

insert into public.shop_members (shop_id, phone, name, role) values
  ('00000000-0000-4000-8000-00000000000a', '919000000005', 'Test Owner', 'owner'),
  ('00000000-0000-4000-8000-00000000000b', '919000000005', 'Test Owner', 'owner'),
  ('00000000-0000-4000-8000-00000000000a', '919000000006', 'Test Staff', 'staff'),
  ('00000000-0000-4000-8000-00000000000c', '919000000007', 'Test Cafe Owner', 'owner'),
  ('00000000-0000-4000-8000-00000000000d', '919000000008', 'Test Dhaba Owner', 'owner');

insert into public.shop_bank_details (shop_id, pan, account_name, account_number, ifsc, verified_at) values
  ('00000000-0000-4000-8000-00000000000a', 'ABCDE1234F', 'Test Sharma Bakery', '000000000001', 'TEST0000001', now()),
  ('00000000-0000-4000-8000-00000000000c', 'ABCDE1234G', 'Test Green Cafe', '000000000002', 'TEST0000002', now());

insert into public.bag_types (id, shop_id, title, description, veg, photo, menu_value, price) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000000a', 'Evening bakery bag', 'A mix of today''s breads and pastries.', true, 'tying', 500, 199),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000b', 'Bread bag', 'Two loaves baked this morning.', true, 'loaf', 240, 99),
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-00000000000c', 'Cafe surprise bag', 'Sandwiches and a cake slice.', false, 'tarts', 450, 179);
insert into public.listings (shop_id, bag_type_id, title, description, veg, photo, menu_value, price, qty_total, qty_left, pickup_from, pickup_till)
select shop_id, id, title, description, veg, photo, menu_value, price, 5, 5, now(), now() + interval '4 hours'
from public.bag_types;
