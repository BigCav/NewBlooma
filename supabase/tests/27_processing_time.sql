create or replace function is_service() returns boolean language sql stable set search_path to 'public' as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role' $$; -- rolled back with the rest
-- Processing time: someone else fits in the wait and nowhere else, on every way in, and moving or stretching keeps it right.
do $t$
declare sa uuid := pg_temp.f('sa'); ua uuid := pg_temp.f('ua'); us uuid := pg_temp.f('us'); o uuid := pg_temp.f('stfa'); s uuid := pg_temp.f('stfs'); cut uuid := pg_temp.f('svca'); cl uuid := pg_temp.f('cla');
  colour uuid; trim_ uuid; b1 uuid; b2 uuid; b3 uuid; b bookings; t timestamptz; d date; tz text := 'Pacific/Auckland'; r text; n int; x jsonb;
  mk text := 'select create_booking(%L, %L, %L, %L, array[%L]::uuid[])';
  sl text := 'select 1 from available_slots(%L, array[%L]::uuid[], %L, %L, %L, %L) a where a.starts_at = %L';
begin
  select starts_at, (starts_at at time zone tz)::date into t, d from bookings where id = pg_temp.f('bka'); -- ten in the morning
  delete from bookings where id = pg_temp.f('bka');
  insert into services (salon_id, category_id, name, duration_min, price_cents, gap_after_min, gap_min) select sa, category_id, 'Colour', 120, 18000, 45, 30 from services where id = cut returning id into colour;
  insert into services (salon_id, category_id, name, duration_min, price_cents) select sa, category_id, 'Trim', 45, 3000 from services where id = cut returning id into trim_;
  insert into service_staff values (colour, o), (colour, s), (trim_, o), (trim_, s) on conflict do nothing;
  perform pg_temp.ok(pg_temp.err_of(format('update services set gap_min = 80 where id = %L', colour)) = '23514', 'a wait longer than the service was accepted');
  perform pg_temp.ok(pg_temp.err_of(format('update services set gap_after_min = 0 where id = %L', colour)) = '23514', 'a wait with no work before it was accepted');

  b1 := pg_temp.id_as(us, format(mk, sa, cl, o, t, colour));
  select * into b from bookings where id = b1;
  perform pg_temp.ok(b.gaps = '{[45,75)}' and b.ends_at = t + interval '2 hours' and b.busy = tstzmultirange(tstzrange(t, t + interval '45 min'), tstzrange(t + interval '75 min', t + interval '2 hours')), 'the wait was not kept on the booking');
  -- What is offered: the wait starts at 10:45. A half hour fits exactly, three quarters does not.
  perform pg_temp.ok(pg_temp.cnt_as(ua, format(sl, sa, cut, o, d, d, 'staff', t + interval '45 min')) = '1', 'the wait was not offered for a short service');
  perform pg_temp.ok(pg_temp.cnt_as(ua, format(sl, sa, cut, o, d, d, 'public', t + interval '45 min')) = '1', 'the wait was not offered online');
  perform pg_temp.ok(pg_temp.cnt_as(ua, format(sl, sa, cut, o, d, d, 'staff', t + interval '60 min')) = '0', 'a time running past the wait was offered');
  perform pg_temp.ok(pg_temp.cnt_as(ua, format(sl, sa, trim_, o, d, d, 'staff', t + interval '45 min')) = '0', 'a service too long for the wait was offered');
  perform pg_temp.ok(pg_temp.cnt_as(ua, format(sl, sa, cut, o, d, d, 'staff', t + interval '15 min')) = '0', 'time with the client was offered');
  -- A second colour can be woven into the first only when both sets of hands-on time are clear.
  perform pg_temp.ok(pg_temp.dml_as(ua, format(mk, sa, cl, o, t + interval '15 min', colour)) = 'ERR 23P01', 'two colours overlapped while both needed hands');
  perform pg_temp.ok(pg_temp.dml_as(ua, format(mk, sa, cl, o, t + interval '50 min', cut)) = 'ERR 23P01', 'a booking ran out of the wait');
  b2 := pg_temp.id_as(ua, format(mk, sa, cl, o, t + interval '45 min', cut));
  perform pg_temp.ok(b2 is not null, 'the wait could not be booked');
  perform pg_temp.ok(pg_temp.dml_as(ua, format(mk, sa, cl, o, t + interval '45 min', cut)) = 'ERR 23P01', 'the wait was booked twice');
  perform pg_temp.ok(pg_temp.cnt_as(ua, format(sl, sa, cut, o, d, d, 'public', t + interval '45 min')) = '0', 'a filled wait was still offered');

  -- Running late: both move together, though one sits inside the other.
  r := pg_temp.dml_as(us, format('select shift_bookings(array[%L, %L]::uuid[], 15)', b1, b2)); perform pg_temp.ok(r like 'OK%', 'they could not be moved together: ' || r);
  perform pg_temp.ok((select starts_at from bookings where id = b1) = t + interval '15 min' and (select starts_at from bookings where id = b2) = t + interval '60 min', 'they did not move by the same time');
  b3 := pg_temp.id_as(ua, format(mk, sa, cl, o, t + interval '135 min', cut));
  perform pg_temp.ok(pg_temp.dml_as(ua, format('select shift_bookings(array[%L, %L]::uuid[], 15)', b1, b2)) = 'ERR 23P01', 'a delay landed on someone else');
  perform pg_temp.ok((select starts_at from bookings where id = b2) = t + interval '60 min', 'half of a refused delay was kept');
  perform pg_temp.ok(pg_temp.dml_as(pg_temp.f('ub'), format('select shift_bookings(array[%L]::uuid[], 15)', b1)) like 'ERR%', 'another salon could delay it');
  delete from bookings where id in (b2, b3);

  -- Moving keeps the wait; stretching adds to the finish; shrinking takes the finish, then the wait, then drops it.
  perform pg_temp.dml_as(ua, format('select move_booking(%L, %L, %L, 120)', b1, s, t)); perform pg_temp.ok((select gaps from bookings where id = b1) = '{[45,75)}', 'a move lost the wait');
  perform pg_temp.dml_as(ua, format('select move_booking(%L, %L, %L, 150)', b1, s, t)); perform pg_temp.ok((select gaps from bookings where id = b1) = '{[45,75)}' and (select ends_at from bookings where id = b1) = t + interval '150 min', 'stretching moved the wait');
  perform pg_temp.dml_as(ua, format('select move_booking(%L, %L, %L, 70)', b1, s, t)); perform pg_temp.ok((select gaps from bookings where id = b1) = '{[45,65)}', 'shrinking did not shorten the wait: ' || (select gaps::text from bookings where id = b1));
  perform pg_temp.dml_as(ua, format('select move_booking(%L, %L, %L, 50)', b1, s, t)); perform pg_temp.ok((select gaps from bookings where id = b1) is null, 'a visit with no room for a wait kept one');
  perform pg_temp.dml_as(ua, format('select move_booking(%L, %L, %L, 120)', b1, s, t));
  -- Adding a cut puts it after the colour, so the wait stays where it was; taking the colour off takes the wait with it.
  perform pg_temp.dml_as(ua, format('select edit_booking(%L, %L, array[%L]::uuid[], array[%L]::uuid[])', b1, t, colour, trim_)); perform pg_temp.ok((select gaps from bookings where id = b1) is null and (select ends_at from bookings where id = b1) = t + interval '45 min', 'the wait outlived its service');
  perform pg_temp.dml_as(ua, format('select edit_booking(%L, %L, null, array[%L]::uuid[])', b1, t, colour)); perform pg_temp.ok((select gaps from bookings where id = b1) = '{[45,75)}' and (select ends_at from bookings where id = b1) = t + interval '165 min', 'colour and trim are not in the right order');
  -- The client moves it with their own link
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  perform client_reschedule((select token from booking_tokens where booking_id = b1 and purpose = 'manage_booking'), t + interval '3 hours');
  perform pg_temp.ok((select gaps from bookings where id = b1) = '{[45,75)}' and (select starts_at from bookings where id = b1) = t + interval '3 hours', 'a client''s move lost the wait');
  -- Reports count time worked
  x := pg_temp.json_as(ua, format('select report_dashboard(%L, %L, %L, %L)', d, d, d - 7, d - 7));
  perform pg_temp.ok((select (m ->> 'booked_min')::int from jsonb_array_elements(x -> 'team') m where m ->> 'staff_id' = s::text) = 135, 'the report counts the wait as time booked');
  perform pg_temp.ok((select sum((h ->> 'booked')::int) from jsonb_array_elements(x -> 'heat') h) = 135, 'the busy times chart counts the wait');
end $t$;
-- Random days with waits: everything offered can be booked, and nobody is ever needed in two places.
do $t$
declare sa uuid := pg_temp.f('sa'); cl uuid := pg_temp.f('cla'); cat uuid; o uuid := pg_temp.f('stfa'); d date := (date_trunc('week', now() + interval '10 days'))::date + 1; ids uuid[] := '{}'; v uuid; s uuid; t0 timestamptz; i int; k int; q uuid[]; n int; inside int := 0;
begin
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  select category_id into cat from services where id = pg_temp.f('svca');
  for i in 1..5 loop
    insert into services (salon_id, category_id, name, duration_min, price_cents, gap_after_min, gap_min) values (sa, cat, 'R' || i, (array[120, 90, 30, 20, 45])[i], 1000, (array[40, 30, 0, 0, 0])[i], (array[45, 35, 0, 0, 0])[i]) returning id into v;
    insert into service_staff values (v, o) on conflict do nothing; ids := ids || v;
  end loop;
  for k in 1..6 loop
    perform setseed(k / 10.0);
    for i in 1..40 loop
      q := case when random() < 0.3 then array[ids[1 + floor(random() * 2)::int], ids[3 + floor(random() * 3)::int]] else array[ids[1 + floor(random() * 5)::int]] end;
      s := null; select a.staff_id, a.starts_at into s, t0 from available_slots(sa, q, o, d, d, 'public', 15) a order by random() limit 1;
      continue when s is null;
      begin perform create_booking(sa, cl, s, t0, q, 'staff', null, 'public'); exception when others then raise exception 'FAIL: an offered time was refused: %', sqlerrm; end;
    end loop;
    select count(*) into n from bookings a join bookings b on a.staff_id = b.staff_id and a.id < b.id and a.busy && b.busy where a.staff_id = o and (a.starts_at at time zone 'Pacific/Auckland')::date = d;
    perform pg_temp.ok(n = 0, 'someone was needed in two places');
    select count(*) into n from bookings a join bookings b on a.staff_id = b.staff_id and a.id < b.id and tstzrange(a.starts_at, a.ends_at) && tstzrange(b.starts_at, b.ends_at) where a.staff_id = o and (a.starts_at at time zone 'Pacific/Auckland')::date = d;
    inside := inside + n;
    delete from bookings where staff_id = o and (starts_at at time zone 'Pacific/Auckland')::date = d;
  end loop;
  perform pg_temp.ok(inside > 0, 'no wait was ever filled, so this tested nothing');
end $t$;
