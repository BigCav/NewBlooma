-- Dragging an appointment on the calendar: a new time, team member or length, saved in one step.
-- The length lives on the booking's service lines (a booking's length is always the sum of them), so editing its services or a client
-- moving it later keeps the length the salon chose. Opening hours, shifts and blocked time are checked by the app before this, as for
-- every other way of moving a booking; overlaps are stopped by the table itself.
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
  end if;

  update bookings set staff_id = p_staff, starts_at = p_starts_at, ends_at = p_starts_at + make_interval(mins => p_minutes) where id = b.id;
end $$;
revoke execute on function move_booking(uuid, uuid, timestamptz, int) from public, anon;
grant execute on function move_booking(uuid, uuid, timestamptz, int) to authenticated;
