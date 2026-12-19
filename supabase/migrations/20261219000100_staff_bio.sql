-- A short About text for each team member, shown on their public profile and edited by the owner in Team.
-- Additive: a new optional column, so screens that do not read it keep working.
alter table public.staff add column if not exists bio text;
alter table public.staff drop constraint if exists staff_bio_length;
alter table public.staff add constraint staff_bio_length check (bio is null or char_length(bio) <= 600);
-- staff is readable column by column (pay rates are private), so the new column joins the readable list.
grant select (bio) on public.staff to authenticated;
