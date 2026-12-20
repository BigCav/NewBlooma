-- Reminders and waiting emails every five minutes. Vercel's schedule (vercel.json) allows only one run a day on this plan, so the database
-- calls the app instead: pg_cron runs this every five minutes and pg_net makes the request.
-- The token is made here and kept only in the vault. The app asks the database to check it (tick_token_ok), so it is never copied anywhere.
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'blooma_tick_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'blooma_tick_secret');
  end if;
end $$;

create or replace function tick_token_ok(p_token text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  return coalesce((select digest(decrypted_secret, 'sha256') = digest(coalesce(p_token, ''), 'sha256') from vault.decrypted_secrets where name = 'blooma_tick_secret'), false);
end $$;
revoke all on function tick_token_ok(text) from public, anon, authenticated;
grant execute on function tick_token_ok(text) to service_role;

select cron.schedule('blooma-tick', '*/5 * * * *', $$
  select net.http_get(
    url := 'https://blooma.co.nz/api/cron/tick',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'blooma_tick_secret')),
    timeout_milliseconds := 55000
  )
$$);
