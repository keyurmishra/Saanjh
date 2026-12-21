-- Every 10 minutes, close bookings nobody collected.
create extension if not exists pg_cron;
select cron.schedule('close-missed-pickups', '*/10 * * * *', 'select private.close_missed_pickups()');
