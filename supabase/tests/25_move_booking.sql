create or replace function is_service() returns boolean language sql stable set search_path to 'public' as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role' $$; -- rolled back with the rest: a direct database login counts as the service otherwise
-- Dragging an appointment: new time, team member or length in one step, with every rule that must hold, and the length kept afterwards.
do $t$
declare sa uuid := pg_temp.f('sa'); ua uuid := pg_temp.f('ua'); us uuid := pg_temp.f('us'); ub uuid := pg_temp.f('ub');
  bk uuid := pg_temp.f('bka'); o uuid := pg_temp.f('stfa'); s uuid := pg_temp.f('stfs'); cut uuid := pg_temp.f('svca'); wash uuid; lone uuid; b bookings; b2 uuid; t timestamptz; r text;
  mv text := 'select move_booking(%L, %L, %L, %s)';
begin
  insert into services (salon_id, category_id, name, duration_min, price_cents) select sa, category_id, 'Wash A', 15, 2000 from services where id = cut returning id into wash;
  insert into services (salon_id, category_id, name, duration_min, price_cents) select sa, category_id, 'Owner only', 15, 2000 from services where id = cut returning id into lone;
  insert into service_staff values (wash, o), (wash, s), (lone, o) on conflict do nothing;
  insert into booking_services (booking_id, service_id, price_cents, duration_min) values (bk, cut, 5000, 30), (bk, wash, 2000, 15);
  update bookings set ends_at = starts_at + interval '45 minutes' where id = bk returning starts_at into t;

  r := pg_temp.dml_as(us, format(mv, bk, s, t + interval '2 hours', 45)); perform pg_temp.ok(r like 'OK%', 'a stylist could not move a booking: ' || r);
  select * into b from bookings where id = bk;
  perform pg_temp.ok(b.staff_id = s and b.starts_at = t + interval '2 hours' and b.ends_at = b.starts_at + interval '45 minutes', 'time and team member were not both saved');
  perform pg_temp.ok((select sum(duration_min) from booking_services where booking_id = bk) = 45, 'a plain move changed the length');

  perform pg_temp.dml_as(ua, format(mv, bk, s, b.starts_at, 90));
  perform pg_temp.ok((select sum(duration_min) from booking_services where booking_id = bk) = 90, 'a longer booking is not the sum of its services');
  perform pg_temp.dml_as(ua, format(mv, bk, s, b.starts_at, 15));
  perform pg_temp.ok((select sum(duration_min) from booking_services where booking_id = bk) = 15 and (select min(duration_min) from booking_services where booking_id = bk) >= 1, 'a shorter booking is not the sum of its services');
  perform pg_temp.dml_as(ua, format(mv, bk, s, b.starts_at, 60));
  perform pg_temp.dml_as(ua, format('select edit_booking(%L, %L, null, null)', bk, b.starts_at + interval '15 minutes'));
  perform pg_temp.ok((select ends_at - starts_at from bookings where id = bk) = interval '60 minutes', 'moving it another way lost the chosen length');
  perform pg_temp.ok((select sum(price_cents) from booking_services where booking_id = bk) = 7000, 'the price changed');

  -- What must be refused
  insert into bookings (salon_id, client_id, staff_id, starts_at, ends_at, status) values (sa, pg_temp.f('cla'), o, t, t + interval '30 minutes', 'confirmed') returning id into b2;
  perform pg_temp.ok(pg_temp.dml_as(ua, format(mv, bk, o, t, 60)) = 'ERR 23P01', 'two appointments could overlap');
  perform pg_temp.ok((select staff_id from bookings where id = bk) = s and (select sum(duration_min) from booking_services where booking_id = bk) = 60, 'a refused move left something behind');
  perform pg_temp.ok(pg_temp.dml_as(ub, format(mv, bk, s, t, 60)) like 'ERR%', 'another salon could move it');
  perform pg_temp.ok(pg_temp.dml_as(ua, format(mv, bk, pg_temp.f('stfb'), t, 60)) like 'ERR%', 'it could go to another salon''s team member');
  perform pg_temp.ok(pg_temp.dml_as(ua, format(mv, bk, s, t, 0)) like 'ERR%' and pg_temp.dml_as(ua, format(mv, bk, s, t, 5000)) like 'ERR%', 'a silly length was accepted');
  perform pg_temp.dml_as(ua, format('select move_booking(%L, %L, %L, 30)', b2, o, t));
  insert into booking_services (booking_id, service_id, price_cents, duration_min) values (b2, lone, 2000, 30);
  perform pg_temp.ok(pg_temp.dml_as(ua, format(mv, b2, s, t, 30)) like 'ERR%', 'it went to someone who does not offer the service');
  insert into sales (salon_id, booking_id, client_id, staff_id, status, subtotal_cents, tax_rate, tax_inclusive, tax_cents, total_cents) values (sa, bk, pg_temp.f('cla'), s, 'pending', 7000, 0, false, 0, 7000);
  perform pg_temp.ok(pg_temp.dml_as(ua, format(mv, bk, o, t + interval '4 hours', 60)) like 'ERR%', 'a booking with a sale changed team member');
  perform pg_temp.ok(pg_temp.dml_as(ua, format(mv, bk, s, t + interval '4 hours', 60)) like 'OK%', 'a booking with a sale could not change time');
  update bookings set status = 'cancelled' where id = b2;
  perform pg_temp.ok(pg_temp.dml_as(ua, format(mv, b2, o, t, 30)) like 'ERR%', 'a cancelled booking could be moved');
  perform set_config('request.jwt.claims', '{"role":"anon"}', true); set local role anon;
  begin perform move_booking(bk, s, t, 60); r := 'ALLOWED'; exception when others then r := 'ERR'; end; reset role;
  perform pg_temp.ok(r = 'ERR', 'a stranger could move a booking');
end $t$;
