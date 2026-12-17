create or replace function is_service() returns boolean language sql stable set search_path to 'public' as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role' $$; -- rolled back with the rest
-- Repeat bookings: all or nothing, one email, and cancelling one with everything after it.
do $t$
declare sa uuid := pg_temp.f('sa'); ua uuid := pg_temp.f('ua'); us uuid := pg_temp.f('us'); ub uuid := pg_temp.f('ub'); o uuid := pg_temp.f('stfa'); cl uuid := pg_temp.f('cla'); cut uuid := pg_temp.f('svca');
  colour uuid; b1 uuid; t timestamptz; r text; w timestamptz[]; ser uuid; mid uuid; last_ uuid; n int; p jsonb;
  rp text := 'select repeat_booking(%L, %L::timestamptz[], %L)';
begin
  select starts_at into t from bookings where id = pg_temp.f('bka'); delete from bookings where id = pg_temp.f('bka');
  insert into services (salon_id, category_id, name, duration_min, price_cents, gap_after_min, gap_min) select sa, category_id, 'Colour', 90, 18000, 30, 30 from services where id = cut returning id into colour;
  insert into service_staff values (colour, o) on conflict do nothing;
  b1 := pg_temp.id_as(ua, format('select create_booking(%L, %L, %L, %L, array[%L, %L]::uuid[])', sa, cl, o, t, colour, cut));
  w := array[t + interval '28 days', t + interval '56 days', t + interval '84 days', t + interval '112 days'];
  r := pg_temp.dml_as(us, format(rp, b1, w, false)); perform pg_temp.ok(r like 'OK%', 'a repeat failed: ' || r);
  select series_id into ser from bookings where id = b1;
  perform pg_temp.ok((select count(*) from bookings where series_id = ser) = 5, 'not every date was booked');
  perform pg_temp.ok((select count(*) from bookings x where series_id = ser and gaps = '{[30,60)}' and ends_at - starts_at = interval '2 hours' and status = 'confirmed' and staff_id = o and client_id = cl
    and (select sum(price_cents) from booking_services l where l.booking_id = x.id) = 23000 and exists (select 1 from booking_tokens k where k.booking_id = x.id)) = 5, 'a copy is not the same appointment');
  perform pg_temp.ok((select count(*) from notifications_outbox m join bookings x on x.id = m.booking_id where x.series_id = ser) = 1 and (select payload ->> 'series' from notifications_outbox where booking_id = b1) = 'true', 'the client would not get exactly one email');
  -- A clash stops the lot
  perform pg_temp.ok(pg_temp.dml_as(ua, format(rp, b1, array[t + interval '140 days', t + interval '56 days'], false)) = 'ERR 23P01', 'a repeat landed on another booking');
  perform pg_temp.ok((select count(*) from bookings where series_id = ser) = 5, 'half of a refused repeat was kept');
  perform pg_temp.ok(pg_temp.dml_as(ua, format(rp, b1, array[now() - interval '1 day'], false)) like 'ERR%' and pg_temp.dml_as(ua, format(rp, b1, '{}'::timestamptz[], false)) like 'ERR%' and pg_temp.dml_as(ua, format(rp, b1, array[now() + interval '3 years'], false)) like 'ERR%', 'a silly date was accepted');
  perform pg_temp.ok(pg_temp.dml_as(ub, format(rp, b1, array[t + interval '140 days'], false)) like 'ERR%', 'another salon could repeat it');
  -- Adding more later sends one new email
  update notifications_outbox set status = 'sent' where booking_id = b1;
  select id into last_ from bookings where series_id = ser order by starts_at desc limit 1;
  perform pg_temp.dml_as(ua, format(rp, last_, array[t + interval '140 days', t + interval '168 days'], true));
  perform pg_temp.ok((select count(*) from bookings where series_id = ser) = 7, 'more dates did not join the series');
  perform pg_temp.ok((select count(*) from notifications_outbox m join bookings x on x.id = m.booking_id where x.series_id = ser and m.template = 'booking_confirmation' and m.status = 'queued') = 1, 'adding dates did not send one email');
  -- Cancel from the middle: earlier ones stay, one email lists the rest, and one that is paid for is kept.
  select id into mid from bookings where series_id = ser order by starts_at offset 2 limit 1;
  insert into sales (salon_id, booking_id, client_id, staff_id, status, method, subtotal_cents, tax_rate, tax_inclusive, tax_cents, total_cents, paid_at) values (sa, last_, cl, o, 'paid', 'cash', 23000, 0, false, 0, 23000, now());
  perform pg_temp.ok(pg_temp.dml_as(ub, format('select cancel_series(%L, %L)', mid, 'Other')) like 'ERR%', 'another salon could cancel it');
  r := pg_temp.dml_as(us, format('select cancel_series(%L, %L)', mid, 'Client cancelled')); perform pg_temp.ok(r like 'OK%', 'the series could not be cancelled: ' || r);
  perform pg_temp.ok((select string_agg(case when status = 'cancelled' then 'x' else 'o' end, '' order by starts_at) from bookings where series_id = ser) = 'ooxxoxx', 'the wrong ones were cancelled');
  select count(*), min(payload::text)::jsonb into n, p from notifications_outbox m join bookings x on x.id = m.booking_id where x.series_id = ser and m.template = 'booking_cancelled';
  perform pg_temp.ok(n = 1 and jsonb_array_length(p -> 'also') = 3, 'the client would not get one cancellation email that lists the rest');
  perform pg_temp.ok((select count(*) from bookings where series_id = ser and cancel_reason = 'Client cancelled') = 4, 'the reason was not kept');
  -- Cancelling one on its own still emails as before
  update bookings set status = 'cancelled' where id = (select id from bookings where series_id = ser and status = 'confirmed' order by starts_at offset 1 limit 1);
  perform pg_temp.ok((select count(*) from notifications_outbox m join bookings x on x.id = m.booking_id where x.series_id = ser and m.template = 'booking_cancelled') = 2, 'a single cancellation sent no email');
  perform set_config('request.jwt.claims', '{"role":"anon"}', true); set local role anon;
  begin perform repeat_booking(b1, array[t + interval '200 days'], false); r := 'ALLOWED'; exception when others then r := 'ERR'; end; reset role; perform pg_temp.ok(r = 'ERR', 'a stranger could repeat a booking');
end $t$;
