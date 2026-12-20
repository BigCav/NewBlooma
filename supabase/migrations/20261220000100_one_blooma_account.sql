-- One client account for all of Blooma, not one per salon.
-- The per-salon functions (client_register, client_login, client_session, ...) stay as they are while the live site still calls them.
-- These versions ignore which salon the client is on. Once the new code is live, accounts that share an email are merged and email
-- becomes unique across Blooma (20261220000200_one_blooma_account_go_live.sql).

-- Is there a Blooma account for this email? The booking steps ask so an existing client signs in instead of registering again.
create or replace function client_account_exists(p_email text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  return exists (select 1 from client_accounts where email = lower(trim(coalesce(p_email, ''))));
end $$;

-- Makes the account, unless the email already has one anywhere on Blooma. p_salon is only where they signed up.
create or replace function client_register_any(p_salon uuid, p_name text, p_email text, p_phone text, p_password text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid; v_email text := lower(trim(coalesce(p_email, '')));
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  if length(coalesce(p_password, '')) < 8 then raise exception 'password_too_short'; end if;
  perform pg_advisory_xact_lock(hashtext('client_account:' || v_email));
  if exists (select 1 from client_accounts where email = v_email) then raise exception 'account_exists'; end if;
  insert into client_accounts (salon_id, email, name, phone, password_hash)
  values (p_salon, v_email, trim(p_name), trim(p_phone), crypt(p_password, gen_salt('bf', 10))) returning id into v_id;
  return client_new_session(v_id);
end $$;

-- Signs in with email and password at any salon. Until accounts are merged an email can have two (one per salon): either password works.
create or replace function client_login_any(p_email text, p_password text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare a client_accounts; v_newest client_accounts; v_email text := lower(trim(coalesce(p_email, '')));
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into v_newest from client_accounts where email = v_email order by created_at desc limit 1 for update;
  if v_newest.id is null then raise exception 'bad_login'; end if;
  if exists (select 1 from client_accounts where email = v_email and locked_until is not null and locked_until > now()) then raise exception 'too_many_attempts'; end if;
  for a in select * from client_accounts where email = v_email order by created_at desc loop
    if crypt(coalesce(p_password, ''), a.password_hash) = a.password_hash then
      update client_accounts set failed_logins = 0, locked_until = null where email = v_email;
      return client_new_session(a.id);
    end if;
  end loop;
  if v_newest.failed_logins + 1 >= 5 then update client_accounts set failed_logins = 0, locked_until = now() + interval '15 minutes' where id = v_newest.id;
  else update client_accounts set failed_logins = failed_logins + 1 where id = v_newest.id; end if;
  return null; -- reported by return value so the failed attempt persists
end $$;

-- The signed-in client, whichever salon's page they are on.
create or replace function client_session_any(p_token text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r jsonb;
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  select jsonb_build_object('id', a.id, 'name', a.name, 'email', a.email, 'phone', a.phone) into r
  from client_sessions s join client_accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and s.expires_at > now();
  return r;
end $$;

-- Edits their details. The client record at every salon they have booked with follows the account.
create or replace function client_update_details_any(p_account uuid, p_name text, p_email text, p_phone text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare a client_accounts; v_email text := lower(trim(coalesce(p_email, '')));
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into a from client_accounts where id = p_account for update;
  if a.id is null then raise exception 'account_not_found'; end if;
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'name_required'; end if;
  if v_email <> a.email then
    if exists (select 1 from client_accounts where email = v_email) then raise exception 'email_taken'; end if;
    if exists (select 1 from clients c where lower(c.email) = v_email and exists (select 1 from clients o where o.salon_id = c.salon_id and lower(o.email) = a.email)) then raise exception 'email_taken'; end if;
    update clients set email = v_email where lower(email) = a.email;
    update client_accounts set email = v_email where email = a.email; -- an unmerged twin at another salon moves too
  end if;
  update client_accounts set name = trim(p_name), phone = trim(coalesce(p_phone, '')) where email = v_email;
  update clients set name = trim(p_name), phone = coalesce(nullif(trim(coalesce(p_phone, '')), ''), phone) where lower(email) = v_email;
end $$;

-- Password reset links for the Blooma account, from any salon's page.
create or replace function client_request_reset_any(p_email text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid; v_token text;
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from client_password_resets where expires_at < now();
  select id into v_id from client_accounts where email = lower(trim(coalesce(p_email, ''))) order by created_at desc limit 1;
  if v_id is null then return null; end if;
  v_token := encode(gen_random_bytes(32), 'hex');
  insert into client_password_resets (token_hash, account_id, expires_at) values (encode(digest(v_token, 'sha256'), 'hex'), v_id, now() + interval '1 hour');
  return v_token;
end $$;

create or replace function client_reset_valid_any(p_token text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  return exists (select 1 from client_password_resets r where r.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and r.expires_at > now());
end $$;

-- A new password from a reset link applies to the account (and any unmerged twin with the same email).
create or replace function client_reset_password_any(p_token text, p_password text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid; v_email text; v_token text;
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  if length(coalesce(p_password, '')) < 8 then raise exception 'password_too_short'; end if;
  select r.account_id, a.email into v_id, v_email from client_password_resets r join client_accounts a on a.id = r.account_id
    where r.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and r.expires_at > now() for update of r;
  if v_id is null then raise exception 'link_expired'; end if;
  v_token := client_set_password(v_id, p_password);
  update client_accounts set password_hash = (select password_hash from client_accounts where id = v_id), failed_logins = 0, locked_until = null where email = v_email and id <> v_id;
  return v_token;
end $$;

revoke execute on function client_account_exists(text), client_register_any(uuid, text, text, text, text), client_login_any(text, text), client_session_any(text),
  client_update_details_any(uuid, text, text, text), client_request_reset_any(text), client_reset_valid_any(text), client_reset_password_any(text, text) from public, anon, authenticated;
grant execute on function client_account_exists(text), client_register_any(uuid, text, text, text, text), client_login_any(text, text), client_session_any(text),
  client_update_details_any(uuid, text, text, text), client_request_reset_any(text), client_reset_valid_any(text), client_reset_password_any(text, text) to service_role;
