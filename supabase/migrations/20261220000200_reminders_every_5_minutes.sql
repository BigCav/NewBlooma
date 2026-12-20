-- Reminders and waiting emails every five minutes. Vercel's schedule (vercel.json) allows only one run a day on this plan, so the database
-- calls the app instead: pg_cron runs this every five minutes and pg_net makes the request.
-- Before applying: put the same random value in Vercel as TICK_SECRET (production) and in the vault as 'blooma_tick_secret':
--   select vault.create_secret('<the value>', 'blooma_tick_secret');
select cron.schedule('blooma-tick', '*/5 * * * *', $$
  select net.http_get(
    url := 'https://blooma.co.nz/api/cron/tick',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'blooma_tick_secret')),
    timeout_milliseconds := 55000
  )
$$);
