-- A customer's reset link: once, for an hour, for one salon, and never usable by anyone signed in from a browser.
do $t$
declare sa uuid := pg_temp.f('sa'); sb uuid := pg_temp.f('sb'); ua uuid := pg_temp.f('ua'); em text := 'reset-test@example.test';
  old_session text; t1 text; t2 text; s text; acc uuid;
begin
  perform pg_temp.ok(pg_temp.cnt_as(ua, 'select 1 from client_password_resets') like 'ERR%', 'a signed-in owner can read reset links');
  perform pg_temp.ok(pg_temp.dml_as(ua, format('select client_request_reset(%L, %L)', sa, em)) like 'ERR%', 'a signed-in owner can make a reset link');
  perform pg_temp.ok(pg_temp.dml_as(ua, format('select client_reset_password(%L, %L, %L)', sa, 'x', 'password-1')) like 'ERR%', 'a signed-in owner can use a reset link');

  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  old_session := client_register(sa, 'Reset Test', em, '', 'first-password');
  select id into acc from client_accounts where salon_id = sa and email = em;

  perform pg_temp.ok(client_request_reset(sa, 'nobody@example.test') is null, 'an unknown email got a link');
  perform pg_temp.ok(client_request_reset(sb, em) is null, 'the other salon made a link for this customer');
  t1 := client_request_reset(sa, '  Reset-Test@Example.test ');
  t2 := client_request_reset(sa, em);
  perform pg_temp.ok(t1 is not null and t2 is not null and t1 <> t2, 'no link was made');
  perform pg_temp.ok(not exists (select 1 from client_password_resets where token_hash in (t1, t2)), 'the token itself was stored');
  perform pg_temp.ok(client_reset_valid(sa, t1) and client_reset_valid(sa, t2), 'a fresh link is not valid');
  perform pg_temp.ok(not client_reset_valid(sb, t1), 'the link works at another salon');
  perform pg_temp.ok(not client_reset_valid(sa, null) and not client_reset_valid(sa, ''), 'an empty link is valid');

  perform pg_temp.ok(pg_temp.err_of(format('select client_reset_password(%L, %L, %L)', sa, t1, 'short')) <> 'none', 'a short password was saved');
  perform pg_temp.ok(pg_temp.err_of(format('select client_reset_password(%L, %L, %L)', sb, t1, 'second-password')) <> 'none', 'the link worked at another salon');
  perform pg_temp.ok(client_reset_valid(sa, t1), 'a refused password used up the link');

  -- a locked-out customer gets straight back in
  update client_accounts set locked_until = now() + interval '15 minutes' where id = acc;
  s := client_reset_password(sa, t1, 'second-password');
  perform pg_temp.ok(client_session(s, sa) ->> 'email' = em, 'the reset did not sign the customer in');
  perform pg_temp.ok(client_session(old_session, sa) is null, 'the old device stayed signed in');
  perform pg_temp.ok(client_login(sa, em, 'second-password') is not null, 'the new password does not work');
  perform pg_temp.ok(client_login(sa, em, 'first-password') is null, 'the old password still works');
  perform pg_temp.ok(not client_reset_valid(sa, t1) and not client_reset_valid(sa, t2), 'a link still works after the password changed');
  perform pg_temp.ok(pg_temp.err_of(format('select client_reset_password(%L, %L, %L)', sa, t1, 'third-password')) <> 'none', 'a link worked twice');

  -- an hour later, or after the email changes, the link is dead; an ordinary update leaves it alone
  t1 := client_request_reset(sa, em);
  update client_password_resets set expires_at = now() - interval '1 second' where account_id = acc;
  perform pg_temp.ok(not client_reset_valid(sa, t1), 'an expired link is valid');
  perform pg_temp.ok(pg_temp.err_of(format('select client_reset_password(%L, %L, %L)', sa, t1, 'third-password')) <> 'none', 'an expired link worked');
  t1 := client_request_reset(sa, em);
  perform client_update(acc, 'New Name', '');
  perform pg_temp.ok(client_reset_valid(sa, t1), 'changing a name ended the link');
  perform client_update_details(acc, 'New Name', 'reset-moved@example.test', '');
  perform pg_temp.ok(not client_reset_valid(sa, t1), 'a link sent to the old email still works');
end $t$;
