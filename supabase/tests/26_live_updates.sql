-- Live updates: the right salon is told, once per save, with nothing personal in the message, and only its own staff can listen.
do $t$
declare sa uuid := pg_temp.f('sa'); sb uuid := pg_temp.f('sb'); ua uuid := pg_temp.f('ua'); us uuid := pg_temp.f('us'); ub uuid := pg_temp.f('ub'); bk uuid := pg_temp.f('bka'); n int; x jsonb; it uuid; mine text := 'salon:' || pg_temp.f('sa');
begin
  if to_regclass('realtime.messages') is null then raise notice 'no realtime here, skipped'; return; end if;
  -- Each day has its own table, made by the live service once something has connected to it.
  if not exists (select 1 from pg_inherits where inhparent = 'realtime.messages'::regclass and inhrelid::regclass::text like '%' || to_char(now() at time zone 'utc', 'YYYY_MM_DD')) then raise notice 'the live service has not started here, skipped'; return; end if;
  perform set_config('blooma.live_bookings', '', true); perform set_config('blooma.live_inbox_items', '', true);
  delete from realtime.messages where topic in ('salon:' || sa, 'salon:' || sb);

  update bookings set notes = 'Secret note' where id = bk;
  update bookings set notes = 'Secret note 2' where id = bk;
  select count(*) into n from realtime.messages where topic = mine and event = 'change' and private;
  perform pg_temp.ok(n = 1, 'one save should send one message, sent ' || n);
  perform pg_temp.ok((select payload - 'id' from realtime.messages where topic = mine limit 1) = '{"t":"bookings"}', 'the message says more than it should');
  perform pg_temp.ok(not exists (select 1 from realtime.messages where topic = 'salon:' || sb), 'another salon was told');

  perform set_config('blooma.live_bookings', '', true); delete from realtime.messages where topic = mine;
  update bookings set notes = notes where id = bk;
  perform pg_temp.ok(not exists (select 1 from realtime.messages where topic = mine), 'nothing changed, but a message went out');

  insert into inbox_items (salon_id, type, client_id, booking_id) values (sa, 'booking', pg_temp.f('cla'), bk) returning id into it;
  perform pg_temp.ok((select payload ->> 'n' from realtime.messages where topic = mine) = it::text, 'inbox news does not name the item');
  delete from realtime.messages where topic = mine;
  update inbox_items set unread = false where id = it;
  perform pg_temp.ok(not exists (select 1 from realtime.messages where topic = mine and payload ? 'n'), 'reading an item counted as news');
  update inbox_items set unread = true where id = it;
  perform pg_temp.ok(exists (select 1 from realtime.messages where topic = mine and payload ->> 'n' = it::text), 'a new reply was not news');

  -- Who can listen
  perform set_config('realtime.topic', mine, true);
  execute 'create or replace function pg_temp.hears(u uuid, r text) returns boolean language plpgsql as $f$ declare k boolean; begin perform set_config(''request.jwt.claims'', json_build_object(''sub'', u, ''role'', r)::text, true); execute ''set local role '' || quote_ident(r); select exists (select 1 from realtime.messages where topic = current_setting(''realtime.topic'')) into k; reset role; return k; end $f$';
  perform pg_temp.ok(pg_temp.hears(ua, 'authenticated'), 'the owner cannot listen');
  perform pg_temp.ok(pg_temp.hears(us, 'authenticated'), 'a stylist cannot listen');
  perform pg_temp.ok(not pg_temp.hears(ub, 'authenticated'), 'another salon can listen');
  perform pg_temp.ok(not pg_temp.hears(gen_random_uuid(), 'authenticated'), 'a login with no salon can listen');
  perform pg_temp.ok(not pg_temp.hears(null, 'anon'), 'a stranger can listen');
end $t$;
-- A browser cannot send.
do $t$ declare r text; begin
  if to_regclass('realtime.messages') is null then return; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.f('ua'), 'role', 'authenticated')::text, true);
  perform set_config('realtime.topic', 'salon:' || pg_temp.f('sa'), true);
  set local role authenticated;
  begin insert into realtime.messages (topic, extension, event, payload, private) values ('salon:x', 'broadcast', 'change', '{}', true); r := 'ALLOWED'; exception when others then r := 'ERR'; end;
  reset role;
  perform pg_temp.ok(r = 'ERR', 'a browser can send messages');
end $t$;
