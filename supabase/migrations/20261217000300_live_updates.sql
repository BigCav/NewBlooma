-- Live updates: when something changes in a salon, every screen that salon has open is told straight away.
-- The message only says which kind of thing changed (and, for inbox news, the id of the inbox item). It never carries names or details:
-- the screen then loads what changed itself, under the usual access rules.

create or replace function public.live_ping() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_row jsonb := coalesce(v_new, v_old);
  v_kind text := coalesce(tg_argv[0], tg_table_name);
  v_salon text := v_row ->> 'salon_id';
  v_news text;
begin
  if tg_op = 'UPDATE' and v_new = v_old then return null; end if;
  if v_salon is null and v_row ? 'booking_id' then
    select b.salon_id::text into v_salon from public.bookings b where b.id = (v_row ->> 'booking_id')::uuid;
  end if;
  if v_salon is null then return null; end if;
  -- Something unread that was not unread before: news worth a message on the screen.
  if v_kind = 'inbox_items' and coalesce((v_new ->> 'unread')::boolean, false) and not coalesce((v_old ->> 'unread')::boolean, false) then v_news := v_new ->> 'id'; end if;
  -- One message for each kind of change per save, however many rows it touched.
  if v_news is null then
    if current_setting('blooma.live_' || v_kind, true) = v_salon then return null; end if;
    perform set_config('blooma.live_' || v_kind, v_salon, true);
  end if;
  begin
    perform realtime.send(jsonb_strip_nulls(jsonb_build_object('t', v_kind, 'n', v_news)), 'change', 'salon:' || v_salon, true);
  exception when others then null; -- a booking or sale must never fail because the screens could not be told
  end;
  return null;
end $$;
revoke execute on function public.live_ping() from public, anon, authenticated;

do $$ declare t text; begin
  foreach t in array array['bookings','staff_blocks','closed_periods','sales','form_submissions','inbox_items','inbox_messages','waitlist_entries'] loop
    execute format('drop trigger if exists zz_live on public.%I', t);
    execute format('create trigger zz_live after insert or update or delete on public.%I for each row execute function public.live_ping()', t);
  end loop;
end $$;
-- The services on a booking count as a change to the booking.
drop trigger if exists zz_live on public.booking_services;
create trigger zz_live after insert or update or delete on public.booking_services for each row execute function public.live_ping('bookings');

-- Who may listen: signed-in staff, to their own salon only. Nobody may send from a browser (there is no insert rule).
do $$ begin
  if to_regclass('realtime.messages') is not null then
    execute 'drop policy if exists live_own_salon on realtime.messages';
    execute $p$create policy live_own_salon on realtime.messages for select to authenticated
      using (extension = 'broadcast' and (select realtime.topic()) = 'salon:' || (select public.current_salon_id())::text)$p$;
  end if;
end $$;
