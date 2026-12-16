-- Customers can reset a forgotten password. The emailed link carries a random token; only its hash is kept here.
-- A link works once, for one hour, and only for the salon it was made for. Saving a new password signs out every other device.
create table if not exists client_password_resets (
  token_hash text primary key,
  account_id uuid not null references client_accounts(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists client_password_resets_account on client_password_resets (account_id);
alter table client_password_resets enable row level security;
revoke all on client_password_resets from public, anon, authenticated;
grant all on client_password_resets to service_role;

-- Makes a link token for the account with this email, or returns null when there is none.
create or replace function client_request_reset(p_salon uuid, p_email text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid; v_token text;
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from client_password_resets where expires_at < now();
  select id into v_id from client_accounts where salon_id = p_salon and email = lower(trim(p_email));
  if v_id is null then return null; end if;
  v_token := encode(gen_random_bytes(32), 'hex');
  insert into client_password_resets (token_hash, account_id, expires_at) values (encode(digest(v_token, 'sha256'), 'hex'), v_id, now() + interval '1 hour');
  return v_token;
end $$;

-- Is this link still good? Opening it changes nothing, so mail apps that preview links cannot use it up.
create or replace function client_reset_valid(p_salon uuid, p_token text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  return exists (select 1 from client_password_resets r join client_accounts a on a.id = r.account_id
    where r.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and r.expires_at > now() and a.salon_id = p_salon);
end $$;

-- Saves the new password and returns a fresh session, so the customer lands in their account.
create or replace function client_reset_password(p_salon uuid, p_token text, p_password text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid;
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  if length(coalesce(p_password, '')) < 8 then raise exception 'password_too_short'; end if;
  select r.account_id into v_id from client_password_resets r join client_accounts a on a.id = r.account_id
    where r.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and r.expires_at > now() and a.salon_id = p_salon
    for update of r;
  if v_id is null then raise exception 'link_expired'; end if;
  return client_set_password(v_id, p_password);
end $$;

-- Any change of password or email, however it happens, ends every reset link already sent.
create or replace function client_account_ends_resets() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from client_password_resets where account_id = new.id;
  return null;
end $$;
drop trigger if exists client_account_ends_resets on client_accounts;
create trigger client_account_ends_resets after update of email, password_hash on client_accounts
  for each row when (old.email is distinct from new.email or old.password_hash is distinct from new.password_hash)
  execute function client_account_ends_resets();

revoke execute on function client_request_reset(uuid, text), client_reset_valid(uuid, text), client_reset_password(uuid, text, text), client_account_ends_resets() from public, anon, authenticated;
grant execute on function client_request_reset(uuid, text), client_reset_valid(uuid, text), client_reset_password(uuid, text, text) to service_role;
