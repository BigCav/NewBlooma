-- Processing time: the wait while a colour develops. The client stays, but the team member is free, so someone else can be booked in it.
-- Repeat bookings: the same appointment again every few weeks, linked so that one and everything after it can be cancelled together.

/* ---------- processing time: where it is kept ---------- */
-- A service: this many minutes of work first, then this many of waiting. Whatever is left of its length is the work that finishes it.
alter table services
  add column if not exists gap_after_min int not null default 0,
  add column if not exists gap_min int not null default 0;
alter table services drop constraint if exists services_gap_check;
alter table services add constraint services_gap_check check (
  (gap_min = 0 and gap_after_min = 0) or (gap_min >= 5 and gap_after_min >= 5 and gap_after_min + gap_min + 5 <= duration_min));

-- A booking keeps the times it was booked with, so changing the service later never moves anyone.
alter table booking_services
  add column if not exists gap_after_min int not null default 0,
  add column if not exists gap_min int not null default 0;

-- The waits of a whole visit, in minutes from its start. Empty for most bookings.
alter table bookings add column if not exists gaps int4multirange;
alter table bookings drop constraint if exists bookings_gaps_inside;
alter table bookings add constraint bookings_gaps_inside check (
  gaps is null or (lower(gaps) > 0 and upper(gaps) * 60 < extract(epoch from (ends_at - starts_at))));

-- When the team member is actually busy: the visit without its waits. Minutes are the same length in every time zone, so this never varies.
create or replace function booking_busy(p_start timestamptz, p_end timestamptz, p_gaps int4multirange) returns tstzmultirange
language sql immutable parallel safe set search_path = '' as $$
  select tstzmultirange(tstzrange(p_start, p_end, '[)')) - coalesce(
    (select range_agg(tstzrange(p_start + make_interval(mins => lower(g)), p_start + make_interval(mins => upper(g)), '[)')) from unnest(p_gaps) g),
    '{}'::tstzmultirange)
$$;
revoke execute on function booking_busy(timestamptz, timestamptz, int4multirange) from public, anon;
grant execute on function booking_busy(timestamptz, timestamptz, int4multirange) to authenticated, service_role;

alter table bookings add column if not exists busy tstzmultirange generated always as (booking_busy(starts_at, ends_at, gaps)) stored;

-- Nobody can be in two places at once, waits aside. Checked once per save rather than row by row, so a whole day can be moved together.
alter table bookings add constraint bookings_no_overlap exclude using gist (staff_id with =, busy with &&)
  where (status <> all (array['cancelled'::booking_status, 'no_show'::booking_status])) deferrable initially immediate;
alter table bookings drop constraint if exists bookings_staff_id_tstzrange_excl;

-- Services with a wait go first (a colour, then the cut), the longest of them first. src/lib/gaps.ts follows the same order.
create or replace function booking_gaps(p_booking uuid) returns int4multirange language sql stable set search_path = public as $$
  select range_agg(int4range(t.before + t.gap_after_min, t.before + t.gap_after_min + t.gap_min)) from (
    select gap_after_min, gap_min, coalesce(sum(duration_min) over (order by (gap_min > 0) desc, duration_min desc, service_id rows between unbounded preceding and 1 preceding), 0)::int as before
    from booking_services where booking_id = p_booking) t where t.gap_min > 0
$$;
create or replace function service_gaps(p_services uuid[]) returns int4multirange language sql stable set search_path = public as $$
  select range_agg(int4range(t.before + t.gap_after_min, t.before + t.gap_after_min + t.gap_min)) from (
    select gap_after_min, gap_min, coalesce(sum(duration_min) over (order by (gap_min > 0) desc, duration_min desc, id rows between unbounded preceding and 1 preceding), 0)::int as before
    from services where id = any(p_services)) t where t.gap_min > 0
$$;
revoke execute on function booking_gaps(uuid), service_gaps(uuid[]) from public, anon, authenticated;

/* ---------- free times ---------- */
-- A time is free when the parts someone is needed for are free. Besides every quarter of an hour, a visit can start as soon as another part ends,
-- which is also the moment a wait begins.
create or replace function available_slots_excluding(p_salon uuid, p_service_ids uuid[], p_staff uuid, p_from date, p_to date, p_mode text, p_step integer, p_exclude uuid)
returns table (staff_id uuid, starts_at timestamptz, ends_at timestamptz) language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_tz text; v_dur int; v_n int; v_set salon_settings; v_notice interval; v_window interval; v_gaps int4multirange;
begin
  perform assert_salon_access(p_salon);
  if p_to < p_from or p_to - p_from > 62 then raise exception 'invalid_range'; end if;
  select timezone into v_tz from salons where id = p_salon;
  select count(*), coalesce(sum(duration_min), 0) into v_n, v_dur
    from services where id = any(p_service_ids) and salon_id = p_salon and active and (p_mode <> 'public' or online_bookable);
  if v_n = 0 or v_n <> cardinality(p_service_ids) then return; end if;
  v_gaps := service_gaps(p_service_ids);
  select * into v_set from salon_settings where salon_id = p_salon;
  if p_mode = 'public' and not v_set.online_booking then return; end if;
  v_notice := case v_set.min_notice when 'none' then interval '0' when '1h' then interval '1 hour' when '2h' then interval '2 hours' else interval '24 hours' end;
  v_window := (case v_set.booking_window when '1w' then 7 when '2w' then 14 when '4w' then 28 else 56 end) * interval '1 day';

  return query
  with cand as (
    select st.id as sid, dd::date as d,
           greatest(h.open_time, sh.start_time) as ws, least(h.close_time, sh.end_time) as we
    from generate_series(p_from, p_to, interval '1 day') dd
    join opening_hours h on h.salon_id = p_salon and h.is_open and h.weekday = extract(isodow from dd)::int - 1
                 and not exists (select 1 from closed_periods cp where cp.salon_id = p_salon and dd::date between cp.starts_on and cp.ends_on)
    join staff st on st.salon_id = p_salon and st.active and (p_staff is null or st.id = p_staff)
                 and (p_mode <> 'public' or st.online_bookable)
    join staff_shifts sh on sh.staff_id = st.id and sh.weekday = h.weekday
    where (select count(*) from service_staff ss where ss.staff_id = st.id and ss.service_id = any(p_service_ids)) = (select count(*) from services xs where xs.id = any(p_service_ids) and not xs.is_addon)
  ), slots as (
    select c.sid, (g.local_ts at time zone v_tz) as s
    from cand c,
         lateral generate_series(c.d::timestamp + c.ws, c.d::timestamp + c.we - make_interval(mins => v_dur), make_interval(mins => p_step)) as g(local_ts)
    union
    select c.sid, (e.ts at time zone v_tz) as s
    from cand c
    cross join lateral (
      select (upper(part) at time zone v_tz) as ts from bookings b cross join lateral unnest(b.busy) part
        where b.staff_id = c.sid and (p_exclude is null or b.id <> p_exclude) and b.status not in ('cancelled', 'no_show')
          and b.busy && tstzrange(c.d::timestamp at time zone v_tz, (c.d + 1)::timestamp at time zone v_tz)
      union
      select (k.ends_at at time zone v_tz) from staff_blocks k
        where k.staff_id = c.sid and k.ends_at >= (c.d::timestamp at time zone v_tz) and k.ends_at < ((c.d + 1)::timestamp at time zone v_tz)
    ) e
    where e.ts >= c.d::timestamp + c.ws and e.ts <= c.d::timestamp + c.we - make_interval(mins => v_dur)
  ), want as (
    select sl.sid, sl.s, case when v_gaps is null then tstzmultirange(tstzrange(sl.s, sl.s + make_interval(mins => v_dur), '[)')) else booking_busy(sl.s, sl.s + make_interval(mins => v_dur), v_gaps) end as need
    from slots sl
    where (p_mode = 'public' and sl.s >= now() + v_notice and sl.s < now() + v_window or p_mode <> 'public' and sl.s >= now())
  )
  select w.sid, w.s, w.s + make_interval(mins => v_dur)
  from want w
  where not exists (select 1 from bookings b where b.staff_id = w.sid and (p_exclude is null or b.id <> p_exclude) and b.status not in ('cancelled', 'no_show') and b.busy && w.need)
    and not exists (select 1 from staff_blocks k where k.staff_id = w.sid and tstzrange(k.starts_at, k.ends_at, '[)') && w.need)
  order by w.s, w.sid;
end $$;

-- The same list with nothing left out: one set of rules, so the two can never disagree.
create or replace function available_slots(p_salon uuid, p_service_ids uuid[], p_staff uuid, p_from date, p_to date, p_mode text default 'public', p_step integer default 15)
returns table (staff_id uuid, starts_at timestamptz, ends_at timestamptz) language sql stable security definer set search_path = public as $$
  select * from available_slots_excluding(p_salon, p_service_ids, p_staff, p_from, p_to, p_mode, p_step, null)
$$;

/* ---------- booking, changing and moving ---------- */
create or replace function create_booking(p_salon uuid, p_client uuid, p_staff uuid, p_starts_at timestamptz, p_service_ids uuid[], p_source booking_source default 'staff', p_notes text default null, p_mode text default 'staff')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_tz text; v_dur int; v_n int; v_set salon_settings; v_id uuid; v_status booking_status; v_email text; v_day date;
begin
  perform assert_salon_access(p_salon);
  if not exists (select 1 from clients where id = p_client and salon_id = p_salon) then raise exception 'client_not_found'; end if;
  if not exists (select 1 from staff where id = p_staff and salon_id = p_salon and active) then raise exception 'staff_not_found'; end if;
  select count(*), coalesce(sum(duration_min), 0) into v_n, v_dur from services where id = any(p_service_ids) and salon_id = p_salon and active;
  if v_n = 0 or v_n <> cardinality(p_service_ids) then raise exception 'service_not_found'; end if;
  if (select count(*) from service_staff where staff_id = p_staff and service_id = any(p_service_ids)) <> (select count(*) from services xs where xs.id = any(p_service_ids) and not xs.is_addon) then
    raise exception 'staff_cannot_perform';
  end if;
  if p_mode in ('public', 'offer') then
    if not exists (select 1 from services where id = any(p_service_ids) and not is_addon) then raise exception 'service_not_found'; end if;
    if exists (select 1 from services x where x.id = any(p_service_ids) and x.is_addon
               and not exists (select 1 from service_addons sa where sa.addon_id = x.id and sa.service_id = any(p_service_ids))) then
      raise exception 'service_not_found';
    end if;
  end if;

  select timezone into v_tz from salons where id = p_salon;
  select * into v_set from salon_settings where salon_id = p_salon;
  v_day := (p_starts_at at time zone v_tz)::date;

  if p_mode in ('public', 'offer') then
    if not exists (select 1 from available_slots(p_salon, p_service_ids, p_staff, v_day, v_day, case when p_mode = 'public' then 'public' else 'offer' end) a
                   where a.starts_at = p_starts_at) then
      raise exception 'slot_unavailable';
    end if;
  end if;

  v_status := case when p_source = 'online' and not v_set.auto_confirm then 'pending' else 'confirmed' end;
  insert into bookings (salon_id, client_id, staff_id, starts_at, ends_at, status, source, notes, gaps)
  values (p_salon, p_client, p_staff, p_starts_at, p_starts_at + make_interval(mins => v_dur), v_status, p_source, nullif(trim(p_notes), ''), service_gaps(p_service_ids))
  returning id into v_id;

  insert into booking_services (booking_id, service_id, price_cents, duration_min, gap_after_min, gap_min)
  select v_id, id, price_cents, duration_min, gap_after_min, gap_min from services where id = any(p_service_ids);

  insert into booking_tokens (salon_id, purpose, booking_id, expires_at)
  values (p_salon, 'manage_booking', v_id, p_starts_at + interval '30 days');

  if p_source = 'online' then
    insert into inbox_items (salon_id, type, client_id, booking_id, body)
    values (p_salon, (case when v_status = 'pending' then 'request' else 'booking' end)::inbox_type, p_client, v_id, null);
  end if;

  select email into v_email from clients where id = p_client;
  if v_email is not null and v_set.email_confirmations and v_status = 'confirmed' then
    insert into notifications_outbox (salon_id, booking_id, channel, to_address, template)
    values (p_salon, v_id, 'email', v_email, 'booking_confirmation') on conflict do nothing;
  end if;
  return v_id;
end $$;

create or replace function edit_booking(p_booking uuid, p_starts_at timestamptz, p_remove uuid[], p_add uuid[]) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings; v_dur int;
begin
  select * into b from bookings where id = p_booking for update;
  if b.id is null then raise exception 'booking_not_found'; end if;
  perform assert_salon_access(b.salon_id);
  if b.status in ('cancelled', 'no_show', 'completed') then raise exception 'booking_not_editable'; end if;

  delete from booking_services where booking_id = p_booking and service_id = any(coalesce(p_remove, '{}'::uuid[]));
  insert into booking_services (booking_id, service_id, price_cents, duration_min, gap_after_min, gap_min)
    select p_booking, s.id, s.price_cents, s.duration_min, s.gap_after_min, s.gap_min
    from services s
    where s.id = any(coalesce(p_add, '{}'::uuid[])) and s.salon_id = b.salon_id and s.active
      and not exists (select 1 from booking_services x where x.booking_id = p_booking and x.service_id = s.id);

  select coalesce(sum(duration_min), 0) into v_dur from booking_services where booking_id = p_booking;
  if v_dur <= 0 then raise exception 'booking_needs_service'; end if;
  update bookings set starts_at = p_starts_at, ends_at = p_starts_at + make_interval(mins => v_dur), gaps = booking_gaps(p_booking) where id = p_booking;
end $$;

create or replace function move_booking(p_booking uuid, p_staff uuid, p_starts_at timestamptz, p_minutes int) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings; r record; v_left int; v_cut int;
begin
  select * into b from bookings where id = p_booking for update;
  if b.id is null then raise exception 'booking_not_found'; end if;
  perform assert_salon_access(b.salon_id);
  if b.status in ('cancelled', 'no_show', 'completed') then raise exception 'booking_not_editable'; end if;
  if p_starts_at is null or p_minutes is null or p_minutes < 5 or p_minutes > 720 then raise exception 'invalid_length'; end if;

  if p_staff is distinct from b.staff_id then
    if not exists (select 1 from staff where id = p_staff and salon_id = b.salon_id and active) then raise exception 'staff_not_found'; end if;
    -- A sale belongs to the team member who earned it.
    if exists (select 1 from sales where booking_id = b.id and status <> 'refunded') then raise exception 'booking_has_sale'; end if;
    if exists (select 1 from booking_services bs join services s on s.id = bs.service_id
               where bs.booking_id = b.id and not s.is_addon
                 and not exists (select 1 from service_staff ss where ss.staff_id = p_staff and ss.service_id = s.id)) then
      raise exception 'staff_cannot_perform';
    end if;
  end if;

  select p_minutes - coalesce(sum(duration_min), 0) into v_left from booking_services where booking_id = b.id;
  if v_left > 0 then
    update booking_services set duration_min = duration_min + v_left
    where booking_id = b.id and service_id = (select service_id from booking_services where booking_id = b.id order by duration_min desc, service_id limit 1);
  elsif v_left < 0 then
    for r in select service_id, duration_min from booking_services where booking_id = b.id order by duration_min desc, service_id loop
      v_cut := least(-v_left, r.duration_min - 1);
      update booking_services set duration_min = duration_min - v_cut where booking_id = b.id and service_id = r.service_id;
      v_left := v_left + v_cut;
      exit when v_left >= 0;
    end loop;
    -- A shorter visit takes it off the finish first, then off the wait; at least five minutes of each are left, or the wait goes.
    update booking_services set gap_min = case when duration_min - gap_after_min >= 10 then duration_min - gap_after_min - 5 else 0 end,
                                gap_after_min = case when duration_min - gap_after_min >= 10 then gap_after_min else 0 end
    where booking_id = b.id and gap_min > 0 and gap_after_min + gap_min + 5 > duration_min;
  end if;

  update bookings set staff_id = p_staff, starts_at = p_starts_at, ends_at = p_starts_at + make_interval(mins => p_minutes), gaps = booking_gaps(b.id) where id = b.id;
end $$;

create or replace function client_reschedule(p_token text, p_starts_at timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t booking_tokens; b bookings; v_tz text; v_dur int; v_day date; v_old timestamptz; v_ids uuid[];
begin
  if not is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into t from booking_tokens where token = p_token and purpose = 'manage_booking';
  if t.token is null or t.expires_at < now() then raise exception 'link_expired'; end if;
  select * into b from bookings where id = t.booking_id for update;
  if b.status not in ('pending', 'confirmed') or b.starts_at <= now() then raise exception 'not_reschedulable'; end if;
  select timezone into v_tz from salons where id = b.salon_id;
  select array_agg(service_id), coalesce(sum(duration_min), 0) into v_ids, v_dur from booking_services where booking_id = b.id;
  v_day := (p_starts_at at time zone v_tz)::date;
  if not exists (select 1 from available_slots_excluding(b.salon_id, v_ids, b.staff_id, v_day, v_day, 'public', 15, b.id) a where a.starts_at = p_starts_at) then
    raise exception 'slot_unavailable';
  end if;
  v_old := b.starts_at;
  update bookings set starts_at = p_starts_at, ends_at = p_starts_at + make_interval(mins => v_dur), gaps = booking_gaps(b.id) where id = b.id;
  insert into inbox_items (salon_id, type, client_id, booking_id, body, status)
  values (b.salon_id, 'reschedule', b.client_id, b.id, 'Moved by the client from ' || to_char(v_old at time zone v_tz, 'Dy DD Mon FMHH12:MIam') || ' to ' || to_char(p_starts_at at time zone v_tz, 'Dy DD Mon FMHH12:MIam') || '.', 'handled');
  return jsonb_build_object('starts_at', p_starts_at, 'ends_at', p_starts_at + make_interval(mins => v_dur));
end $$;

-- "Running late": everything still to come moves by the same number of minutes, all of it or none of it. Done in one save because someone booked
-- into a wait sits inside another visit, so there is no order in which they could be moved one by one.
create or replace function shift_bookings(p_ids uuid[], p_minutes int) returns int
language plpgsql security definer set search_path = public as $$
declare v_salon uuid; n int;
begin
  if p_minutes is null or p_minutes < 5 or p_minutes > 240 or cardinality(p_ids) not between 1 and 60 then raise exception 'invalid_length'; end if;
  select salon_id into v_salon from bookings where id = p_ids[1];
  if v_salon is null then raise exception 'booking_not_found'; end if;
  perform assert_salon_access(v_salon);
  update bookings set starts_at = starts_at + make_interval(mins => p_minutes), ends_at = ends_at + make_interval(mins => p_minutes)
  where id = any(p_ids) and salon_id = v_salon and status in ('pending', 'confirmed');
  get diagnostics n = row_count;
  if n <> cardinality(p_ids) then raise exception 'booking_not_editable'; end if;
  return n;
end $$;
revoke execute on function shift_bookings(uuid[], int) from public, anon;
grant execute on function shift_bookings(uuid[], int) to authenticated, service_role;

/* ---------- repeat bookings ---------- */
alter table bookings add column if not exists series_id uuid;
create index if not exists bookings_series_idx on bookings (series_id, starts_at) where series_id is not null;

-- The same appointment (client, team member, services, length and price) at other times: all of them or none. The client gets one email that
-- lists every date: the confirmation of this booking if it has not gone yet, otherwise (p_tell) a new one.
create or replace function repeat_booking(p_booking uuid, p_starts timestamptz[], p_tell boolean default true) returns int
language plpgsql security definer set search_path = public as $$
declare b bookings; v_series uuid; v_id uuid; v_first uuid; s timestamptz; n int := 0; v_email text; v_on boolean;
begin
  select * into b from bookings where id = p_booking for update;
  if b.id is null then raise exception 'booking_not_found'; end if;
  perform assert_salon_access(b.salon_id);
  if b.status in ('cancelled', 'no_show', 'pending') then raise exception 'booking_not_editable'; end if;
  if coalesce(cardinality(p_starts), 0) not between 1 and 52 then raise exception 'invalid_repeat'; end if;
  if exists (select 1 from unnest(p_starts) x where x is null or x <= now() or x > now() + interval '2 years') then raise exception 'invalid_repeat'; end if;
  if not exists (select 1 from staff where id = b.staff_id and active) then raise exception 'staff_not_found'; end if;
  if not exists (select 1 from booking_services where booking_id = b.id)
     or exists (select 1 from booking_services l join services x on x.id = l.service_id where l.booking_id = b.id and not x.active) then raise exception 'service_not_found'; end if;
  if exists (select 1 from booking_services l join services x on x.id = l.service_id where l.booking_id = b.id and not x.is_addon
             and not exists (select 1 from service_staff ss where ss.staff_id = b.staff_id and ss.service_id = x.id)) then raise exception 'staff_cannot_perform'; end if;

  v_series := coalesce(b.series_id, gen_random_uuid());
  if b.series_id is null then update bookings set series_id = v_series where id = b.id; end if;
  for s in select distinct x from unnest(p_starts) x order by x loop
    insert into bookings (salon_id, client_id, staff_id, starts_at, ends_at, status, source, gaps, series_id)
    values (b.salon_id, b.client_id, b.staff_id, s, s + (b.ends_at - b.starts_at), 'confirmed', 'staff', b.gaps, v_series) returning id into v_id;
    insert into booking_services (booking_id, service_id, price_cents, duration_min, gap_after_min, gap_min)
      select v_id, service_id, price_cents, duration_min, gap_after_min, gap_min from booking_services where booking_id = b.id;
    insert into booking_tokens (salon_id, purpose, booking_id, expires_at) values (b.salon_id, 'manage_booking', v_id, s + interval '30 days');
    v_first := coalesce(v_first, v_id); n := n + 1;
  end loop;

  update notifications_outbox set payload = coalesce(payload, '{}'::jsonb) || '{"series":true}'::jsonb
  where booking_id = b.id and template = 'booking_confirmation' and status = 'queued' and b.starts_at > now();
  if not found and p_tell then
    select email into v_email from clients where id = b.client_id;
    select coalesce(email_confirmations, true) into v_on from salon_settings where salon_id = b.salon_id;
    if v_email is not null and coalesce(v_on, true) then
      insert into notifications_outbox (salon_id, booking_id, channel, to_address, template, payload)
      values (b.salon_id, v_first, 'email', v_email, 'booking_confirmation', '{"series":true}') on conflict do nothing;
    end if;
  end if;
  return n;
end $$;
revoke execute on function repeat_booking(uuid, timestamptz[], boolean) from public, anon;
grant execute on function repeat_booking(uuid, timestamptz[], boolean) to authenticated, service_role;

-- Cancels an appointment and the ones after it in its series. Anyone already here, and anything already paid for, is left alone.
create or replace function cancel_series(p_booking uuid, p_reason text) returns int
language plpgsql security definer set search_path = public as $$
declare b bookings; n int; v_also jsonb; v_lead uuid;
begin
  select * into b from bookings where id = p_booking for update;
  if b.id is null then raise exception 'booking_not_found'; end if;
  perform assert_salon_access(b.salon_id);
  if b.status not in ('pending', 'confirmed') then raise exception 'booking_not_editable'; end if;
  -- One email for all of them: the one for the first still to come, which lists the rest.
  v_lead := b.id;
  if b.starts_at <= now() then
    select coalesce((select x.id from bookings x where x.series_id = b.series_id and x.salon_id = b.salon_id and x.starts_at > now() and x.status = 'confirmed'
      and not exists (select 1 from sales s where s.booking_id = x.id and s.status = 'paid') order by x.starts_at limit 1), b.id) into v_lead;
  end if;
  perform set_config('blooma.series_cancel', v_lead::text, true);
  with gone as (
    update bookings x set status = 'cancelled', cancelled_at = now(), cancel_reason = p_reason
    where x.id = b.id or (b.series_id is not null and x.series_id = b.series_id and x.salon_id = b.salon_id and x.starts_at > b.starts_at and x.status in ('pending', 'confirmed')
      and not exists (select 1 from sales s where s.booking_id = x.id and s.status = 'paid'))
    returning x.id, x.starts_at)
  select count(*)::int, jsonb_agg(starts_at order by starts_at) filter (where id <> v_lead and starts_at > now()) into n, v_also from gone;
  perform set_config('blooma.series_cancel', '', true);
  if v_also is not null then
    update notifications_outbox set payload = coalesce(payload, '{}'::jsonb) || jsonb_build_object('also', v_also)
    where booking_id = v_lead and template = 'booking_cancelled' and status = 'queued';
  end if;
  return n;
end $$;
revoke execute on function cancel_series(uuid, text) from public, anon;
grant execute on function cancel_series(uuid, text) to authenticated, service_role;

create or replace function queue_cancellation_email() returns trigger language plpgsql security definer set search_path = public as $$
declare v_email text; v_on boolean; v_lead text := coalesce(current_setting('blooma.series_cancel', true), '');
begin
  if v_lead <> '' and v_lead <> new.id::text then return new; end if;
  if new.status = 'cancelled' and old.status in ('confirmed', 'checked_in', 'in_progress') and new.starts_at > now() then
    select email into v_email from clients where id = new.client_id;
    select coalesce(email_confirmations, true) into v_on from salon_settings where salon_id = new.salon_id;
    if v_email is not null and coalesce(v_on, true) then
      insert into notifications_outbox (salon_id, booking_id, channel, to_address, template)
      values (new.salon_id, new.id, 'email', v_email, 'booking_cancelled') on conflict do nothing;
    end if;
  end if;
  return new;
end $$;

/* ---------- reports: time booked means time worked, so a wait someone else was booked into is not counted twice ---------- */
do $$
declare d text; n text; was text;
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname = 'report_dashboard';
  if d is null then raise exception 'report_dashboard not found'; end if;
  if position('unnest(b.busy)' in d) > 0 then return; end if;
  n := replace(d, 'select sum(extract(epoch from (b.ends_at - b.starts_at)) / 60) from bookings b', 'select sum(extract(epoch from (upper(w) - lower(w))) / 60) from bookings b cross join lateral unnest(b.busy) w');
  if n = d then raise exception 'team minutes not found'; end if;
  was := n;
  n := replace(n, 'extract(hour from (b.starts_at at time zone v_tz)) * 60 + extract(minute from (b.starts_at at time zone v_tz))', 'extract(hour from (lower(w) at time zone v_tz)) * 60 + extract(minute from (lower(w) at time zone v_tz))');
  if n = was then raise exception 'heat start not found'; end if;
  was := n;
  n := replace(n, 'extract(epoch from (b.ends_at - b.starts_at)) / 60 as e', 'extract(epoch from (upper(w) - lower(w))) / 60 as e');
  if n = was then raise exception 'heat end not found'; end if;
  was := n;
  n := regexp_replace(n, 'from bookings b(\s+where b\.salon_id = v_salon and b\.status not in \(''cancelled'', ''no_show''\)\s+and b\.starts_at >= \(p_to - 55\))', 'from bookings b cross join lateral unnest(b.busy) w\1');
  if n = was then raise exception 'heat source not found'; end if;
  execute n;
end $$;
