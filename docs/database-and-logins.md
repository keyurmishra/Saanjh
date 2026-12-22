# Database and logins

One app, one shared database, three views: customers, shops and the Saanjh team.

## Who can do what

| | Customer | Shop staff | Shop owner | Support | Operations | Super admin |
|---|---|---|---|---|---|---|
| Reserve food, see own pickup codes | yes | yes | yes | yes | yes | yes |
| List food, hand over orders (own shop) | | yes | yes | | | |
| Prices, team, bank details, earnings (own shop) | | | yes | | | |
| See orders at every shop | | | | yes | yes | yes |
| Cancel an order, settle a complaint | | | | yes | | yes |
| Add, approve or suspend a shop, see bank details | | | | | yes | yes |
| Commission, payouts, admin team, log | | | | | | yes |

- Every shop row carries `shop_id`. Row-level security in
  `supabase/migrations/*_accounts_and_shops.sql` checks it on every query, so one shop cannot
  read or change another shop's data even if a page has a bug.
- The browser cannot write orders, roles, bank details or shop status directly. Those go through
  database functions that check the caller. Every admin function also writes to `admin_log`.
- People are invited by phone number. `my_access()` connects the invitation when that number logs in.
- One owner can have many shops. Each branch is its own row in `shops`.

## Pages

- `/`, `/tonight`, `/login`, `/orders`: customers
- `/shop/login`, `/shop`: owners and staff
- `/admin/login`, `/admin`: the Saanjh team

Commission is 0% and hidden, along with payouts, until the terms with shops are agreed.
To bring it back, set `COMMISSION_ON` in `lib/features.ts` and a rate for each shop.

## Run it on a computer

Needs Docker.

    pnpm install
    npx supabase start          # prints the URL and publishable key
    cp .env.example .env.local  # paste both values
    pnpm dev

`supabase/seed.sql` has test shops and people. They all log in with the code `123456`.

Check the separation rules after any database change:

    npx supabase test db

## Going live, once

1. Create a Supabase project in Mumbai (`ap-south-1`), then `npx supabase link` and `npx supabase db push`.
   Do not run `seed.sql` on it.
2. In Authentication, turn on Phone, connect an SMS provider and keep **phone confirmations on**.
   Access is granted by phone number, so an unconfirmed phone must never count. Turn Email off.
3. Remove `auth.sms.test_otp` from `supabase/config.jsonc` before ever running `supabase config push`.
4. Add the first super admin in the Supabase SQL editor, with the country code and no plus sign:

       insert into public.admins (phone, name, role) values ('91XXXXXXXXXX', 'Your name', 'super_admin');

5. For a prototype without SMS, add test numbers in Authentication with a **different random code for each
   number** and an end date. Never use `123456` online, never publish the numbers, and keep only made-up
   data in the database. Anyone with a number and its code can log in as that person.
6. Set the two values from `.env.example` in Vercel.

## Not built yet

Online payment and automatic split, QR codes, the closing-time price drop, the first-order discount,
photo uploads, reviews, and WhatsApp messages. See the product brief.
