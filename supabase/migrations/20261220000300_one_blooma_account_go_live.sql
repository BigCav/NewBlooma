-- Go live for one Blooma account: accounts that share an email become one, and email is unique across Blooma from now on.
-- The newest account for an email is kept (its password is the one that works). Signed-in devices and reset links of the others move to it.
-- Bookings and client records are untouched: they belong to the salon's client record, not the account.
with ranked as (
  select id, email, first_value(id) over (partition by email order by created_at desc) keep from client_accounts
), moved_s as (
  update client_sessions s set account_id = r.keep from ranked r where s.account_id = r.id and r.id <> r.keep returning 1
), moved_r as (
  update client_password_resets p set account_id = r.keep from ranked r where p.account_id = r.id and r.id <> r.keep returning 1
)
delete from client_accounts a using ranked r where a.id = r.id and r.id <> r.keep;

create unique index if not exists client_accounts_email_key on client_accounts (email);
