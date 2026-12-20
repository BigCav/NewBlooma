'use server';
import { flushOutbox, sendCustomMessage, sendSoon } from '@/lib/notify';
import { releaseOnline, startOnline, startTerminal, terminalInFlight } from '@/lib/windcave';
import { headers } from 'next/headers';
import { dropEmptyThread, ensureThread, logStaffMessage, replyUrl } from '@/lib/conversation';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireCtx, friendly } from '@/lib/session';
import { CANCEL_REASONS, addDaysYmd, dayInfo } from '@/lib/cal';
import { busyParts, gapsOf, hit, parseGaps, resizeLines, startTimes, waitsOf, type Gap, type GapLine, type Part } from '@/lib/gaps';
import { zonedToUtc, minutesOfDay, ymd as ymdOf, time12, toCents } from '@/lib/format';
import { duration, refDigits, plural } from '@/lib/display';
import { firstName } from '@/lib/people';
import { clashText, clientClash } from '@/lib/client-clash';
import { buildCfg, buildClosed, buildHours, buildOffers, buildRecent, buildServices } from './base';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

export async function createAppointment(_: unknown, fd: FormData) {
  const { sb, salon } = await requireCtx();
  let clientId = s(fd, 'client_id');
  if (!clientId) {
    const name = s(fd, 'new_name'); if (!name) return { error: 'Choose a client or enter a new one.' };
    const email = s(fd, 'new_email') || null;
    const { data, error } = await sb.from('clients').insert({ salon_id: salon.id, name, email, phone: s(fd, 'new_phone') || null }).select('id').single();
    if (error) return { error: error.code === '23505' ? 'A client with that email already exists. Pick them from the list.' : friendly(error.message) };
    clientId = data.id;
  }
  const services = fd.getAll('service').map(String);
  if (!services.length) return { error: 'Choose at least one service.' };
  const slot = s(fd, 'slot'); if (!slot) return { error: 'Choose a time.' };
  const [staffId, startsAt] = slot.split('|');
  const { data, error } = await sb.rpc('create_booking', { p_salon: salon.id, p_client: clientId, p_staff: staffId, p_starts_at: startsAt, p_service_ids: services, p_source: 'staff', p_notes: s(fd, 'notes') || null, p_mode: 'staff' });
  if (error) return { error: friendly(error.message) };
  sendSoon();
  revalidatePath('/calendar');
  redirect(`/calendar/${data}`);
}

export async function setStatus(fd: FormData) {
  const { sb } = await requireCtx();
  const id = String(fd.get('id')), status = String(fd.get('status'));
  if (status === 'confirmed' && fd.get('approve')) await sb.rpc('confirm_booking', { p_booking: id });
  else await sb.from('bookings').update({ status, ...(status === 'cancelled' ? { cancelled_at: new Date().toISOString() } : {}) }).eq('id', id);
  if (status === 'cancelled' || status === 'confirmed') sendSoon();
  revalidatePath('/calendar'); revalidatePath(`/calendar/${id}`);
}

export async function startCheckout(fd: FormData) {
  const { sb } = await requireCtx();
  const id = String(fd.get('id'));
  const { data: existing } = await sb.from('sales').select('id').eq('booking_id', id).neq('status', 'refunded').maybeSingle();
  if (existing) redirect(`/sales?sale=${existing.id}&pay=1`);
  const { data, error } = await sb.rpc('create_sale', { p_booking: id, p_client: null, p_items: [], p_tip_pct: 0, p_description: null });
  if (error) redirect(`/calendar/${id}?err=${encodeURIComponent(friendly(error.message))}`);
  redirect(`/sales?sale=${data}&pay=1`);
}

/* ---------- Calendar panel actions (return values, no redirects) ---------- */

type R = { error?: string; ok?: true; id?: string; note?: string };

export async function checkInBooking(id: string): Promise<R> {
  const { sb } = await requireCtx();
  const { error } = await sb.from('bookings').update({ status: 'checked_in' }).eq('id', id);
  if (error) return { error: friendly(error.message) };
  revalidatePath('/calendar'); return { ok: true };
}
export async function approveBooking(id: string): Promise<R> {
  const { sb } = await requireCtx();
  const { error } = await sb.rpc('confirm_booking', { p_booking: id });
  if (error) return { error: friendly(error.message) };
  sendSoon();
  revalidatePath('/calendar'); return { ok: true };
}
/** Cancels an appointment. With `later`, every one after it in the same repeat goes too, and the client gets one email about all of them. */
export async function cancelBooking(id: string, reason: string, later = false): Promise<R> {
  const { sb } = await requireCtx();
  if (!(CANCEL_REASONS as readonly string[]).includes(reason)) return { error: 'Choose why it is being cancelled.' };
  let n = 1;
  if (later) {
    const r = await sb.rpc('cancel_series', { p_booking: id, p_reason: reason });
    if (r.error) return { error: friendly(r.error.message) };
    n = Number(r.data);
  } else {
    const { error } = await sb.from('bookings').update({ status: 'cancelled', cancelled_at: new Date().toISOString(), cancel_reason: reason }).eq('id', id);
    if (error) return { error: friendly(error.message) };
  }
  await flushOutbox();
  revalidatePath('/calendar'); return { ok: true, note: n > 1 ? `${n} appointments cancelled` : undefined };
}
export async function noShowBooking(id: string): Promise<R> {
  const { sb } = await requireCtx();
  const { data: b } = await sb.from('bookings').select('status,starts_at').eq('id', id).maybeSingle();
  if (!b) return { error: 'That appointment no longer exists.' };
  if (!['pending', 'confirmed'].includes(b.status)) return { error: 'Only an appointment that has not been checked in can be marked as a no-show.' };
  if (new Date(b.starts_at) > new Date()) return { error: 'You can mark a no-show once the appointment time has passed.' };
  const { error } = await sb.from('bookings').update({ status: 'no_show' }).eq('id', id);
  if (error) return { error: friendly(error.message) };
  revalidatePath('/calendar'); return { ok: true };
}

/** Move a booking between confirmed, checked in and started. A booking that still needs approval is approved first. */
export async function setBookingStatus(id: string, target: 'confirmed' | 'checked_in' | 'in_progress'): Promise<R> {
  const { sb } = await requireCtx();
  if (!['confirmed', 'checked_in', 'in_progress'].includes(target)) return { error: 'Choose a status.' };
  const { data: b } = await sb.from('bookings').select('status,starts_at').eq('id', id).maybeSingle();
  if (!b) return { error: 'That appointment no longer exists.' };
  if (!['pending', 'confirmed', 'checked_in', 'in_progress'].includes(b.status)) return { error: 'This appointment can no longer change status.' };
  if (b.status === target) return { ok: true };
  if (target !== 'confirmed' && new Date(b.starts_at).getTime() - Date.now() > 24 * 3600e3) return { error: 'You can check someone in on the day of their appointment.' };
  if (b.status === 'pending') {
    const r = await sb.rpc('confirm_booking', { p_booking: id });
    if (r.error) return { error: friendly(r.error.message) };
    sendSoon();
    if (target === 'confirmed') { revalidatePath('/calendar'); return { ok: true }; }
  }
  const { error } = await sb.from('bookings').update({ status: target }).eq('id', id);
  if (error) return { error: friendly(error.message) };
  revalidatePath('/calendar'); return { ok: true };
}

/** Busy intervals (minutes) and opening hours for one staff member on one day. */
/** Everything the new-appointment sheet needs, for opening it from pages other than the calendar. */
export async function loadNewAppt() {
  const { sb, salon, settings, staff } = await requireCtx();
  const [{ data: team }, { data: oh }, { data: svc }, { data: ss }, { data: sa }, { data: rc }, { data: cp }] = await Promise.all([
    sb.from('staff').select('id,name,role_title,photo_url').eq('active', true).order('name'),
    sb.from('opening_hours').select('*'),
    sb.from('services').select('id,name,duration_min,gap_after_min,gap_min,price_cents,is_addon,service_categories(name)').eq('active', true).order('name'),
    sb.from('service_staff').select('service_id,staff_id'),
    sb.from('service_addons').select('addon_id,service_id'),
    sb.from('bookings').select('client_id,clients(name,phone)').not('client_id', 'is', null).order('starts_at', { ascending: false }).limit(80),
    sb.from('closed_periods').select('starts_on,ends_on,reason').gte('ends_on', ymdOf(new Date(Date.now() - 2 * 86400000), salon.timezone)),
  ]);
  return {
    today: ymdOf(new Date(), salon.timezone), nowMin: minutesOfDay(new Date(), salon.timezone), tz: salon.timezone, slug: salon.slug,
    team: (team ?? []).map((t) => ({ id: t.id, name: t.name, role: t.role_title ?? '', photo: t.photo_url ?? null })),
    hours: buildHours(oh), closed: buildClosed(cp, ymdOf(new Date(), salon.timezone)), services: buildServices(svc, sa), offers: buildOffers(ss), cfg: buildCfg(settings, staff.app_role), recent: buildRecent(rc),
  };
}

/** Text or email the client of a booking from the calendar. */
export async function messageBookingClient(bookingId: string, text: string): Promise<R> {
  const { sb, salon } = await requireCtx();
  text = text.trim();
  if (!text) return { error: 'Write a message first.' };
  if (text.length > 600) return { error: 'Keep the message under 600 characters.' };
  const { data: b } = await sb.from('bookings').select('client_id,clients(name,email,phone)').eq('id', bookingId).maybeSingle();
  const c = (b as any)?.clients;
  if (!c || !(b as any).client_id) return { error: 'That appointment no longer exists.' };
  const th = await ensureThread(salon.id, (b as any).client_id, bookingId);
  const r = await sendCustomMessage(salon.id, c, text, undefined, replyUrl(th.token));
  if (!r.ok) { if (th.created) await dropEmptyThread(th.id); return { error: r.error }; }
  await logStaffMessage(salon.id, th.id, text);
  return { ok: true, note: `Message sent to ${firstName(c.name, 'the client')}` };
}

type Ctx = Awaited<ReturnType<typeof requireCtx>>;
type DayAvail = { busy: Part[]; /** The waits in other clients' visits, when this person is free. */ waits: Part[]; open: boolean; from: number; to: number; closedWhy?: string };

/** When some team members are busy, and the hours they work, on some days. Asked for in one go, so a long repeat does not mean a query for every date. */
async function availability({ sb, salon }: Pick<Ctx, 'sb' | 'salon'>, staffIds: string[], days: string[], ignore: string[] = []): Promise<(staffId: string, ymd: string) => DayAvail> {
  const tz = salon.timezone, list = [...new Set(days)].sort(), who = [...new Set(staffIds)];
  const on = list.map((d) => `and(starts_at.lt.${zonedToUtc(addDaysYmd(d, 1), '00:00', tz).toISOString()},ends_at.gt.${zonedToUtc(d, '00:00', tz).toISOString()})`).join(',');
  const [{ data: bk }, { data: bl }, { data: oh }, { data: sh }, { data: cl }] = await Promise.all([
    sb.from('bookings').select('id,staff_id,starts_at,ends_at,gaps').in('staff_id', who).not('status', 'in', '(cancelled,no_show)').or(on),
    sb.from('staff_blocks').select('staff_id,starts_at,ends_at').in('staff_id', who).or(on),
    sb.from('opening_hours').select('*'),
    sb.from('staff_shifts').select('staff_id,weekday,start_time,end_time').in('staff_id', who),
    sb.from('closed_periods').select('starts_on,ends_on,reason').lte('starts_on', list[list.length - 1]).gte('ends_on', list[0]),
  ]);
  const mm = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const len = (x: any) => Math.round((new Date(x.ends_at).getTime() - new Date(x.starts_at).getTime()) / 60000);
  return (staffId, ymd) => {
    const wd = dayInfo(ymd).wd, mine = (x: any) => x.staff_id === staffId;
    const visits = ((bk ?? []) as any[]).filter((x) => mine(x) && !ignore.includes(x.id) && ymdOf(x.starts_at, tz) === ymd).map((x) => { const s = minutesOfDay(x.starts_at, tz); return { s, e: s + len(x), gaps: parseGaps(x.gaps) }; });
    const a = zonedToUtc(ymd, '00:00', tz).getTime(), z = zonedToUtc(addDaysYmd(ymd, 1), '00:00', tz).getTime();
    const blocks = ((bl ?? []) as any[]).filter((x) => mine(x) && new Date(x.starts_at).getTime() < z && new Date(x.ends_at).getTime() > a)
      .map((x) => ({ s: new Date(x.starts_at).getTime() <= a ? 0 : minutesOfDay(x.starts_at, tz), e: new Date(x.ends_at).getTime() >= z ? 1440 : minutesOfDay(x.ends_at, tz) }));
    const h = ((oh ?? []) as any[]).find((x) => x.weekday === wd), shift = ((sh ?? []) as any[]).find((x) => mine(x) && x.weekday === wd), shut = ((cl ?? []) as any[]).find((x) => x.starts_on <= ymd && ymd <= x.ends_on);
    const closedWhy: string | undefined = shut ? (shut.reason ?? '') : undefined;
    let from = h?.is_open ? mm(h.open_time) : 0, to = h?.is_open ? mm(h.close_time) : 0;
    if (shift) { from = Math.max(from, mm(shift.start_time)); to = Math.min(to, mm(shift.end_time)); }
    return { busy: [...visits.flatMap((v) => busyParts(v.s, v.e, v.gaps)), ...blocks], waits: visits.flatMap((v) => waitsOf(v.s, v.gaps)), open: !!h?.is_open && !!shift && closedWhy === undefined, from, to, closedWhy };
  };
}

export async function dayAvailability(dayYmd: string, staffId: string, ignoreBooking?: string) {
  return (await availability(await requireCtx(), [staffId], [dayYmd], ignoreBooking ? [ignoreBooking] : []))(staffId, dayYmd);
}

/** Why someone cannot take a visit on a day they have this much on, or '' if they can. `gaps` are the waits in it. */
function whyNot(a: DayAvail, startMin: number, dur: number, gaps: Gap[] = []): string {
  if (a.closedWhy !== undefined) return 'The salon is closed that day' + (a.closedWhy ? ` (${a.closedWhy})` : '') + '.';
  if (!a.open) return 'That team member is not working that day.';
  if (startMin < a.from || startMin + dur > a.to) return 'That would run past closing time. Pick an earlier time.';
  if (hit(busyParts(startMin, startMin + dur, gaps), a.busy)) return 'That time is already booked. Pick another time.';
  return '';
}
async function slotProblem(dayYmd: string, staffId: string, startMin: number, dur: number, ignoreBooking?: string, gaps: Gap[] = []) {
  return whyNot(await dayAvailability(dayYmd, staffId, ignoreBooking), startMin, dur, gaps);
}
/** The client of this booking already has another booking at this time, in words, or ''. A client cannot be in two chairs at once. */
async function clientProblem(bookingId: string, start: Date, end: Date, gaps: Gap[], tz: string, ignore: string[] = []): Promise<string> {
  const { sb } = await requireCtx();
  const { data: b } = await sb.from('bookings').select('client_id,clients(name)').eq('id', bookingId).maybeSingle();
  if (!b?.client_id) return '';
  const c = await clientClash(b.client_id, start, end, gaps, [bookingId, ...ignore]);
  return c ? clashText((b.clients as any)?.name ?? '', c, tz) : '';
}
const LINE_COLS = 'service_id,duration_min,gap_after_min,gap_min';
const lineOf = (l: any): GapLine => ({ id: l.service_id ?? l.id, dur: l.duration_min, gapAfter: l.gap_after_min ?? 0, gap: l.gap_min ?? 0 });
const total = (l: GapLine[]) => l.reduce((a, x) => a + x.dur, 0);
const hhmm = (m: number) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

export async function rescheduleBooking(id: string, dayYmd: string, startMin: number): Promise<R> {
  const { sb, salon } = await requireCtx();
  const { data: b } = await sb.from('bookings').select('starts_at,ends_at,staff_id,gaps').eq('id', id).single();
  if (!b) return { error: 'Appointment not found.' };
  const dur = Math.round((new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime()) / 60000);
  const why = await slotProblem(dayYmd, b.staff_id, startMin, dur, id, parseGaps(b.gaps)); if (why) return { error: why };
  const hh = String(Math.floor(startMin / 60)).padStart(2, '0'), mi = String(startMin % 60).padStart(2, '0');
  const s = zonedToUtc(dayYmd, `${hh}:${mi}`, salon.timezone);
  const e = new Date(s.getTime() + dur * 60000);
  const clash = await clientProblem(id, s, e, parseGaps(b.gaps), salon.timezone); if (clash) return { error: clash };
  const { error } = await sb.from('bookings').update({ starts_at: s.toISOString(), ends_at: e.toISOString() }).eq('id', id);
  if (error) return { error: friendly(error.message) };
  revalidatePath('/calendar'); return { ok: true };
}

/**
 * Put an appointment somewhere else on the calendar (dragged or stretched): a new time, day, team member or length, saved in one step.
 * With `tell`, the client gets a message about it, the same way as "Running late".
 */
export async function placeBooking(id: string, to: { staffId: string; dayYmd: string; startMin: number; durMin: number }, tell: boolean): Promise<R> {
  const { sb, salon } = await requireCtx();
  const tz = salon.timezone, { staffId, dayYmd, startMin, durMin } = to;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dayYmd) || ![startMin, durMin].every(Number.isInteger) || startMin < 0 || startMin > 1439 || durMin < 5 || durMin > 720) return { error: 'That is not a time on the calendar.' };
  const { data: b } = await sb.from('bookings').select('starts_at,ends_at,staff_id,client_id,status,clients(name,email,phone),booking_services(service_id,duration_min,gap_after_min,gap_min,services(name))').eq('id', id).maybeSingle();
  if (!b) return { error: 'That appointment no longer exists.' };
  const was = new Date(b.starts_at), sameTime = ymdOf(b.starts_at, tz) === dayYmd && minutesOfDay(b.starts_at, tz) === startMin;
  const hh = String(Math.floor(startMin / 60)).padStart(2, '0'), mi = String(startMin % 60).padStart(2, '0');
  // An unchanged start is kept exactly as it was.
  const at = sameTime ? was : zonedToUtc(dayYmd, `${hh}:${mi}`, tz);
  if (!sameTime && at.getTime() < Date.now() - 15 * 60000) return { error: 'That time has already passed.' };
  const newGaps = gapsOf(resizeLines(((b.booking_services ?? []) as any[]).map(lineOf), durMin));
  const why = await slotProblem(dayYmd, staffId, startMin, durMin, id, newGaps); if (why) return { error: why };
  const clash = await clientProblem(id, at, new Date(at.getTime() + durMin * 60000), newGaps, tz); if (clash) return { error: clash };
  const { error } = await sb.rpc('move_booking', { p_booking: id, p_staff: staffId, p_starts_at: at.toISOString(), p_minutes: durMin });
  if (error) return { error: friendly(error.message) };
  const c = b.clients as any, who = firstName(c?.name, 'The client');
  let told = '';
  if (tell && (!sameTime || staffId !== b.staff_id) && ['pending', 'confirmed'].includes(b.status)) {
    const { data: st } = await sb.from('staff').select('name').eq('id', staffId).maybeSingle();
    const svc = ((b.booking_services ?? []) as any[]).map((l) => l.services?.name).filter(Boolean).join(' + ') || 'appointment';
    const when = (d: Date) => `${dayInfo(ymdOf(d, tz)).short} at ${time12(d.toISOString(), tz)}`;
    const text = `Hi ${firstName(c?.name, 'there')}, your ${svc} is now on ${when(at)} with ${firstName(st?.name, 'our team')}${sameTime ? '' : `, instead of ${when(was)}`}. If that does not suit, please reply and we will find another time.`;
    told = ', but the message could not be sent';
    if (c?.email || c?.phone) try {
      const th = await ensureThread(salon.id, b.client_id, id);
      const r = await sendCustomMessage(salon.id, c, text, undefined, replyUrl(th.token));
      if (r.ok) { await logStaffMessage(salon.id, th.id, text); told = ' and told about it'; } else if (th.created) await dropEmptyThread(th.id);
    } catch { /* the move itself is saved; the note says the message was not */ }
    revalidatePath('/inbox');
  }
  revalidatePath('/calendar');
  return { ok: true, note: (sameTime && staffId === b.staff_id ? `${who}'s appointment is now ${duration(durMin)}` : `${who} moved to ${dayInfo(dayYmd).short}, ${time12(at.toISOString(), tz)}`) + told };
}

export async function createBlock(staffId: string, dayYmd: string, startMin: number, durMin: number, kind: string): Promise<R> {
  const { sb, salon } = await requireCtx();
  const hh = String(Math.floor(startMin / 60)).padStart(2, '0'), mi = String(startMin % 60).padStart(2, '0');
  const s = zonedToUtc(dayYmd, `${hh}:${mi}`, salon.timezone);
  const e = new Date(s.getTime() + durMin * 60000);
  // Blocking time over booked clients would leave them there with no warning.
  const { data: near } = await sb.from('bookings').select('starts_at,ends_at,gaps,clients(name)').eq('staff_id', staffId).in('status', ['pending', 'confirmed', 'checked_in', 'in_progress']).lt('starts_at', e.toISOString()).gt('ends_at', s.toISOString());
  // Time while a colour develops can be blocked, for a break say.
  const mins = (d: string | Date) => Math.round((new Date(d).getTime() - s.getTime()) / 60000);
  const under = ((near ?? []) as any[]).filter((x) => hit([{ s: 0, e: durMin }], busyParts(mins(x.starts_at), mins(x.ends_at), parseGaps(x.gaps))));
  if (under.length) return { error: `${under.length === 1 ? 'There is an appointment' : 'There are ' + under.length + ' appointments'} in that time (${under.slice(0, 3).map((u: any) => firstName(u.clients?.name, 'Client')).join(', ')}${under.length > 3 ? ' and more' : ''}). Move or cancel ${under.length === 1 ? 'it' : 'them'} first, or use Running late.` };
  const { error } = await sb.from('staff_blocks').insert({ salon_id: salon.id, staff_id: staffId, kind, starts_at: s.toISOString(), ends_at: e.toISOString() });
  if (error) return { error: friendly(error.message) };
  revalidatePath('/calendar'); return { ok: true };
}
export async function deleteBlock(id: string): Promise<R> {
  const { sb } = await requireCtx();
  const { error } = await sb.from('staff_blocks').delete().eq('id', id);
  if (error) return { error: friendly(error.message) };
  revalidatePath('/calendar'); return { ok: true };
}

/** First free time today for a service (optionally with one team member). */
export async function walkinPlan(serviceId: string, staffId: string) {
  const { sb, salon } = await requireCtx();
  const today = ymdOf(new Date(), salon.timezone);
  const { data, error } = await sb.rpc('available_slots', { p_salon: salon.id, p_service_ids: [serviceId], p_staff: staffId === 'any' ? null : staffId, p_from: today, p_to: today, p_mode: 'staff' });
  if (error) return { error: friendly(error.message) };
  const now = Date.now();
  const rows = ((data ?? []) as any[]).filter((r) => new Date(r.starts_at).getTime() >= now - 5 * 60000).sort((x, y) => x.starts_at.localeCompare(y.starts_at));
  if (!rows.length) return { none: true as const };
  const { data: st } = await sb.from('staff').select('id,name').eq('id', rows[0].staff_id).single();
  return { staffId: rows[0].staff_id as string, staff: st?.name ?? '', startsAt: rows[0].starts_at as string, label: time12(rows[0].starts_at, salon.timezone), nowish: new Date(rows[0].starts_at).getTime() - now <= 15 * 60000 };
}
export async function addWalkIn(name: string, clientId: string | null, serviceId: string, staffId: string): Promise<R> {
  const { sb, salon } = await requireCtx();
  name = name.trim(); if (!name) return { error: "Add the client's name." };
  if (!serviceId) return { error: 'Choose a service.' };
  const plan = await walkinPlan(serviceId, staffId);
  if ('error' in plan && plan.error) return { error: plan.error };
  if (!('startsAt' in plan)) return { error: 'No free time today for that service. Try another team member or book it for another day.' };
  // An existing client is only used when picked from the list; a typed name always makes a new one.
  let cid = clientId;
  if (cid) { const { data: ex } = await sb.from('clients').select('id').eq('id', cid).eq('salon_id', salon.id).maybeSingle(); if (!ex) return { error: 'That client no longer exists.' }; }
  else { const { data: c, error: ce } = await sb.from('clients').insert({ salon_id: salon.id, name }).select('id').single(); if (ce) return { error: friendly(ce.message) }; cid = c.id; }
  const { data, error } = await sb.rpc('create_booking', { p_salon: salon.id, p_client: cid, p_staff: plan.staffId, p_starts_at: plan.startsAt, p_service_ids: [serviceId], p_source: 'staff', p_notes: 'Walk-in', p_mode: 'staff' });
  if (error) return { error: friendly(error.message) };
  sendSoon();
  revalidatePath('/calendar');
  return { ok: true, id: data as string, note: `${firstName(name, 'Client')} added with ${firstName(plan.staff, 'a team member')} at ${plan.label}` };
}


/** Create (or recreate with a new tip) the sale for a booking and take payment. Card returns the sale id for the payment screen. */
export async function checkoutBooking(bookingId: string, method: 'card' | 'cash' | 'gift_card', tipPct: number, giftCode?: string, disc?: { kind: string; value: string; note: string }, services?: string[], products?: { productId: string; qty: number }[], packs?: { clientPackageId: string; serviceId: string }[]): Promise<R & { saleId?: string; total?: number; paid?: boolean; resume?: string }> {
  const { sb } = await requireCtx();
  const { data: ex } = await sb.from('sales').select('id,status').eq('booking_id', bookingId).neq('status', 'refunded').maybeSingle();
  if (ex?.status === 'paid') return { error: 'This appointment is already paid.' };
  // A card payment is still open on the terminal for this visit (the page was left while it ran): pick it up, never void or recreate the sale under it.
  if (ex) { const open = await terminalInFlight(ex.id); if (open) return { ok: true, saleId: ex.id, resume: open }; }
  // A card page that was opened and closed without paying would otherwise keep the old sale locked.
  if (ex) await releaseOnline(ex.id);
  if (ex) { const v = await sb.rpc('void_pending_sale', { p_sale: ex.id }); if (v.error) return { error: friendly(v.error.message) }; }
  // Retail items sold with the visit: the database checks stock, prices them and takes them off the shelf when the sale is paid.
  const items = (products ?? []).filter((x) => x.qty > 0).map((x) => ({ product_id: x.productId, qty: Math.floor(x.qty) }));
  const { data: id, error } = await sb.rpc('create_sale', { p_booking: bookingId, p_client: null, p_items: items, p_tip_pct: tipPct, p_description: null });
  if (error) return { error: friendly(error.message) };
  // Services changed at the till: only the sale's lines change, never the booking.
  if (services?.length) {
    const sv = await sb.rpc('set_sale_services', { p_sale: id, p_services: services });
    if (sv.error) { await sb.rpc('void_pending_sale', { p_sale: id }); return { error: friendly(sv.error.message) }; }
    const t = await sb.rpc('set_sale_tip', { p_sale: id, p_pct: tipPct });
    if (t.error) { await sb.rpc('void_pending_sale', { p_sale: id }); return { error: friendly(t.error.message) }; }
  }
  // Visits covered by a package: those service lines become nothing to pay. A visit with nothing left to pay is closed on the spot.
  if (packs?.length) {
    const ap = await sb.rpc('apply_packages_to_sale', { p_sale: id, p_uses: packs.map((x) => ({ client_package_id: x.clientPackageId, service_id: x.serviceId })) });
    if (ap.error) { await sb.rpc('void_pending_sale', { p_sale: id }); return { error: friendly(ap.error.message) }; }
    const { data: left } = await sb.from('sales').select('total_cents').eq('id', id).single();
    if (left && left.total_cents === 0) {
      const done = await sb.rpc('complete_sale', { p_sale: id, p_method: 'package', p_gift_code: null });
      if (done.error) { await sb.rpc('void_pending_sale', { p_sale: id }); return { error: friendly(done.error.message) }; }
      revalidatePath('/calendar'); revalidatePath('/sales'); revalidatePath('/packages');
      return { ok: true, saleId: id as string, paid: true };
    }
    const t = await sb.rpc('set_sale_tip', { p_sale: id, p_pct: tipPct });
    if (t.error) { await sb.rpc('void_pending_sale', { p_sale: id }); return { error: friendly(t.error.message) }; }
  }
  if (disc && disc.kind !== 'none') {
    const v = Number(String(disc.value).replace(/[^0-9.]/g, ''));
    const d = await sb.rpc('set_sale_discount', { p_sale: id, p_kind: disc.kind, p_value: disc.kind === 'amount' ? toCents(disc.value) : v || 0, p_note: disc.note });
    if (d.error) { await sb.rpc('void_pending_sale', { p_sale: id }); return { error: friendly(d.error.message) }; }
    const t = await sb.rpc('set_sale_tip', { p_sale: id, p_pct: tipPct });
    if (t.error) { await sb.rpc('void_pending_sale', { p_sale: id }); return { error: friendly(t.error.message) }; }
  }
  if (method === 'card') return { ok: true, saleId: id as string };
  if (method === 'gift_card' && !String(giftCode ?? '').trim()) { await sb.rpc('void_pending_sale', { p_sale: id }); return { error: 'Enter the gift card code.' }; }
  const done = await sb.rpc('complete_sale', { p_sale: id, p_method: method, p_gift_code: method === 'gift_card' ? String(giftCode).trim().toUpperCase() : null });
  if (done.error) { await sb.rpc('void_pending_sale', { p_sale: id }); return { error: friendly(done.error.message) }; }
  revalidatePath('/calendar'); revalidatePath('/sales'); revalidatePath('/packages');
  return { ok: true, saleId: id as string };
}

/** Open the on-screen Windcave page for a pending sale. With only a card terminal switched on there is no page, so the caller sends the sale to the Sales page. */
export async function startCardForSale(saleId: string): Promise<R & { url?: string; txn?: string }> {
  const { sb, salon } = await requireCtx();
  const { data: pay } = await sb.from('salon_payment_settings').select('online_cards_enabled,terminal_enabled').eq('salon_id', salon.id).maybeSingle();
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_APP_URL || `https://${h.get('x-forwarded-host') ?? h.get('host')}`;
  // With a card terminal switched on, the payment goes straight to it.
  if (pay?.terminal_enabled) { const t = await startTerminal(saleId, origin); return t.error ? { error: t.error } : { ok: true, txn: t.txn }; }
  if (!pay?.online_cards_enabled) return { ok: true };
  const o = await startOnline(saleId, origin);
  return o.error ? { error: o.error } : { ok: true, url: o.url };
}

/** Express checkout: card, no tip, no discount, straight to the on-screen Windcave payment page. */
export async function payNowBooking(bookingId: string): Promise<R & { saleId?: string; url?: string; txn?: string }> {
  const r = await checkoutBooking(bookingId, 'card', 0);
  if (r.error || !r.saleId) return r;
  if (r.resume) return { ok: true, saleId: r.saleId, txn: r.resume };
  const o = await startCardForSale(r.saleId);
  return o.error ? { error: o.error, saleId: r.saleId } : { ok: true, saleId: r.saleId, url: o.url, txn: o.txn };
}

/** Change the services on a booking (and optionally its start), and book services another team member performs as separate appointments. */
export async function editBooking(id: string, dayYmd: string, startMin: number, remove: string[], add: string[], extras: { serviceId: string; staffId: string; startMin: number }[]): Promise<R> {
  const { sb, salon } = await requireCtx();
  const { data: b } = await sb.from('bookings').select('id,client_id,staff_id,starts_at,ends_at').eq('id', id).single();
  if (!b) return { error: 'Appointment not found.' };
  const { data: lines } = await sb.from('booking_services').select(LINE_COLS).eq('booking_id', id);
  const keep = ((lines ?? []) as any[]).filter((l) => !remove.includes(l.service_id));
  const { data: adds } = add.length ? await sb.from('services').select('id,duration_min,gap_after_min,gap_min').in('id', add) : { data: [] as any[] };
  const all = [...keep, ...((adds ?? []) as any[]).filter((x) => !keep.some((l) => l.service_id === x.id))].map(lineOf), dur = total(all);
  if (!keep.length && !(adds ?? []).length && !extras.length) return { error: 'Keep at least one service on the appointment.' };
  // The database only stops two bookings overlapping, so opening hours, shifts and blocked time are checked here.
  if (dur > 0) { const why = await slotProblem(dayYmd, b.staff_id, startMin, dur, id, gapsOf(all)); if (why) return { error: why }; }
  if (extras.length) {
    const { data: xs } = await sb.from('services').select('id,duration_min,gap_after_min,gap_min').in('id', extras.map((x) => x.serviceId));
    for (const x of extras) { const l = ((xs ?? []) as any[]).filter((s) => s.id === x.serviceId).map(lineOf), why = await slotProblem(dayYmd, x.staffId, x.startMin, total(l), undefined, gapsOf(l)); if (why) return { error: why }; }
  }
  {
    // The client cannot be in two chairs at once: check the changed visit and every separate booking against their other bookings.
    const at = (m: number) => zonedToUtc(dayYmd, hhmm(m), salon.timezone);
    if (dur > 0) { const c = await clientProblem(id, at(startMin), at(startMin + dur), gapsOf(all), salon.timezone); if (c) return { error: c }; }
    const { data: xs } = extras.length ? await sb.from('services').select('id,duration_min,gap_after_min,gap_min').in('id', extras.map((x) => x.serviceId)) : { data: [] as any[] };
    for (const x of extras) { const l = ((xs ?? []) as any[]).filter((v) => v.id === x.serviceId).map(lineOf), c = await clientProblem(id, at(x.startMin), at(x.startMin + total(l)), gapsOf(l), salon.timezone); if (c) return { error: c }; }
  }
  if (dur > 0) {
    const hh = String(Math.floor(startMin / 60)).padStart(2, '0'), mi = String(startMin % 60).padStart(2, '0');
    const s0 = zonedToUtc(dayYmd, `${hh}:${mi}`, salon.timezone);
    const up = await sb.rpc('edit_booking', { p_booking: id, p_starts_at: s0.toISOString(), p_remove: remove, p_add: add });
    if (up.error) return { error: friendly(up.error.message) };
  }
  for (const x of extras) {
    const hh = String(Math.floor(x.startMin / 60)).padStart(2, '0'), mi = String(x.startMin % 60).padStart(2, '0');
    const r = await sb.rpc('create_booking', { p_salon: salon.id, p_client: b.client_id, p_staff: x.staffId, p_starts_at: zonedToUtc(dayYmd, `${hh}:${mi}`, salon.timezone).toISOString(), p_service_ids: [x.serviceId], p_source: 'staff', p_notes: null, p_mode: 'staff' });
    sendSoon();
    if (r.error) return { error: friendly(r.error.message) };
  }
  if (dur === 0) { const c = await sb.from('bookings').update({ status: 'cancelled', cancelled_at: new Date().toISOString() }).eq('id', id); if (c.error) return { error: friendly(c.error.message) }; await flushOutbox(); }
  revalidatePath('/calendar'); return { ok: true };
}

/** Book the same services again with the same team member. */
export async function rebookBooking(id: string, dayYmd: string, startMin: number): Promise<R> {
  const { sb, salon } = await requireCtx();
  const { data: b } = await sb.from('bookings').select('client_id,staff_id').eq('id', id).single();
  const { data: lines } = await sb.from('booking_services').select('service_id,services(id,duration_min,gap_after_min,gap_min)').eq('booking_id', id);
  if (!b || !lines?.length) return { error: 'Appointment not found.' };
  // It is booked at the length each service has now, which can differ from last time.
  const now = (lines as any[]).map((l) => l.services).filter(Boolean).map(lineOf);
  const why = await slotProblem(dayYmd, b.staff_id, startMin, total(now), undefined, gapsOf(now)); if (why) return { error: why };
  const hh = String(Math.floor(startMin / 60)).padStart(2, '0'), mi = String(startMin % 60).padStart(2, '0');
  const { error } = await sb.rpc('create_booking', { p_salon: salon.id, p_client: b.client_id, p_staff: b.staff_id, p_starts_at: zonedToUtc(dayYmd, `${hh}:${mi}`, salon.timezone).toISOString(), p_service_ids: lines.map((l) => l.service_id), p_source: 'staff', p_notes: null, p_mode: 'staff' });
  if (error) return { error: friendly(error.message) };
  sendSoon();
  revalidatePath('/calendar'); return { ok: true };
}


export type ClientHit = { id: string; name: string; sub: string };
/** Existing clients whose name, email or phone contains what was typed. */
export async function findClients(q: string): Promise<ClientHit[]> {
  const { sb } = await requireCtx();
  const needle = q.trim().replace(/[%,()*\\]/g, ' ').trim(); if (!needle) return [];
  const digits = needle.replace(/\D/g, '');
  const ors = [`name.ilike.%${needle}%`, `email.ilike.%${needle}%`, ...(digits.length >= 3 ? [`phone.ilike.%${digits}%`] : [])];
  const { data } = await sb.from('clients').select('id,name,email,phone').or(ors.join(',')).order('name').limit(6);
  return ((data ?? []) as any[]).map((c) => ({ id: c.id, name: c.name, sub: c.phone || '' }));
}

/** The seven clients booked most recently, for the client pickers. */
export async function recentClients(): Promise<{ id: string; name: string; phone: string }[]> {
  const { sb } = await requireCtx();
  const { data } = await sb.from('bookings').select('client_id,clients(name,phone)').not('client_id', 'is', null).order('starts_at', { ascending: false }).limit(80);
  return buildRecent(data);
}

export type SearchHit = { id: string; dayYmd: string; start: number; client: string; services: string; staff: string; cat: string };
/** Find bookings by client, service or team member (past 30 days to next 90). */
export async function searchBookings(q: string): Promise<SearchHit[]> {
  const { sb, salon } = await requireCtx();
  const needle = q.trim().toLowerCase(); if (!needle) return [];
  const a = new Date(Date.now() - 180 * 86400000), b = new Date(Date.now() + 180 * 86400000);
  const digits = needle.replace(/\D/g, '');
  // "B-1048" is how a booking reads on every screen, so it finds the booking as well as the bare number.
  const refQ = refDigits(needle);
  const { data } = await sb.from('bookings').select('id,ref_no,starts_at,staff(name),clients(name,phone),booking_services(services(name,service_categories(name)))')
    .gte('starts_at', a.toISOString()).lt('starts_at', b.toISOString()).not('status', 'in', '(cancelled,no_show)').order('starts_at').limit(1000);
  const hits: SearchHit[] = [];
  for (const x of (data ?? []) as any[]) {
    const lines = (x.booking_services ?? []) as any[];
    const services = lines.map((l) => l.services?.name).filter(Boolean).join(' + ');
    const staff = x.staff?.name ?? '', client = x.clients?.name ?? 'Client';
    const phone = String(x.clients?.phone ?? '').replace(/\D/g, '');
    if (!(client + ' ' + services + ' ' + (x.ref_no ?? '')).toLowerCase().includes(needle) && !(/^\d+$/.test(refQ) && String(x.ref_no ?? '').includes(refQ)) && !(digits.length >= 3 && phone.includes(digits))) continue;
    hits.push({ id: x.id, dayYmd: ymdOf(x.starts_at, salon.timezone), start: minutesOfDay(x.starts_at, salon.timezone), client, services, staff, cat: lines[0]?.services?.service_categories?.name ?? '' });
    if (hits.length >= 12) break;
  }
  return hits;
}

/** New appointment: finds or creates the client, books the main services with one team member, and any other services as separate bookings. */
export async function createNewAppointment(name: string, clientId: string | null, staffId: string, dayYmd: string, startMin: number, serviceIds: string[], extras: { serviceId: string; staffId: string }[], repeat: When[] = []): Promise<R> {
  const ctx = await requireCtx(), { sb, salon } = ctx;
  name = name.trim(); if (!name) return { error: "Add the client's name." };
  if (!serviceIds.length) return { error: 'Choose a service.' };
  const { data: svc } = await sb.from('services').select('id,duration_min,gap_after_min,gap_min').in('id', [...serviceIds, ...extras.map((x) => x.serviceId)]);
  // A client cannot be in two chairs at once, so services someone else does are booked one after another, straight after the main visit.
  let next = startMin;
  const visits: Visit[] = [{ staffId, ids: serviceIds }, ...extras.map((x) => ({ staffId: x.staffId, ids: [x.serviceId] }))].map((v) => { const l = ((svc ?? []) as any[]).filter((x) => v.ids.includes(x.id)).map(lineOf), at = next; next += total(l); return { staffId: v.staffId, startMin: at, dur: total(l), gaps: gapsOf(l) }; });
  // Every date is checked before anything is saved, so a repeat never leaves half of itself behind.
  for (const v of visits) { const why = await slotProblem(dayYmd, v.staffId, v.startMin, v.dur, undefined, v.gaps); if (why) return { error: why }; }
  if (clientId) {
    const at = (m: number) => zonedToUtc(dayYmd, hhmm(m), salon.timezone);
    for (const v of visits) { const c = await clientClash(clientId, at(v.startMin), at(v.startMin + v.dur), v.gaps); if (c) return { error: clashText(name, c, salon.timezone) }; }
  }
  if (repeat.length) { const why = await whenProblem(ctx, visits, repeat); if (why) return { error: why }; }
  let cid = clientId;
  if (!cid) {
    // Never merge on name alone: two people can share one. An existing client is only used when picked from the list.
    const { data, error } = await sb.from('clients').insert({ salon_id: salon.id, name }).select('id').single(); if (error) return { error: friendly(error.message) }; cid = data.id;
  }
  const hh = String(Math.floor(startMin / 60)).padStart(2, '0'), mi = String(startMin % 60).padStart(2, '0');
  const at = zonedToUtc(dayYmd, `${hh}:${mi}`, salon.timezone).toISOString();
  const main = await sb.rpc('create_booking', { p_salon: salon.id, p_client: cid, p_staff: staffId, p_starts_at: at, p_service_ids: serviceIds, p_source: 'staff', p_notes: null, p_mode: 'staff' });
  if (main.error) return { error: friendly(main.error.message) };
  sendSoon();
  const made = [main.data as string];
  for (const [k, x] of extras.entries()) {
    const r = await sb.rpc('create_booking', { p_salon: salon.id, p_client: cid, p_staff: x.staffId, p_starts_at: zonedToUtc(dayYmd, hhmm(visits[k + 1].startMin), salon.timezone).toISOString(), p_service_ids: [x.serviceId], p_source: 'staff', p_notes: null, p_mode: 'staff' });
    if (r.error) return { error: 'The main appointment was added, but one extra service could not be booked: ' + friendly(r.error.message), id: main.data as string };
    made.push(r.data as string);
  }
  for (const [k, id] of (repeat.length ? made : []).entries()) {
    // Each separate booking repeats at the same distance after the main visit as on the first date.
    const off = visits[k].startMin - startMin;
    const r = await sb.rpc('repeat_booking', { p_booking: id, p_starts: repeat.map((w) => zonedToUtc(w.dayYmd, hhmm(w.startMin + off), salon.timezone).toISOString()), p_tell: false });
    if (r.error) { revalidatePath('/calendar'); return { error: 'The first appointment was added, but not the repeats: ' + friendly(r.error.message), id: main.data as string }; }
  }
  revalidatePath('/calendar');
  return { ok: true, id: main.data as string };
}


/**
 * A team member is running late: push everything that has not started on a day back by some minutes.
 * Checked first (closing time, shift end, blocked time, anyone already in the chair), then moved all together: someone booked while a colour
 * develops sits inside that visit, so they could not be moved one at a time.
 */
export async function delayStaffDay(staffId: string, dayYmd: string, minutes: number, tell: boolean): Promise<R> {
  const { sb, salon } = await requireCtx();
  const tz = salon.timezone;
  if (![10, 15, 20, 30, 45, 60, 90, 120].includes(minutes)) return { error: 'Choose how late they are running.' };
  const a = zonedToUtc(dayYmd, '00:00', tz), z = zonedToUtc(dayYmd, '23:59:59', tz);
  const [{ data: all }, { data: blocks }, { data: st }, av] = await Promise.all([
    sb.from('bookings').select('id,client_id,starts_at,ends_at,gaps,status,clients(name,email,phone),booking_services(services(name))').eq('staff_id', staffId).not('status', 'in', '(cancelled,no_show)').gte('starts_at', a.toISOString()).lt('starts_at', z.toISOString()).order('starts_at', { ascending: false }),
    sb.from('staff_blocks').select('starts_at,ends_at').eq('staff_id', staffId).lt('starts_at', z.toISOString()).gt('ends_at', a.toISOString()),
    sb.from('staff').select('name').eq('id', staffId).maybeSingle(),
    dayAvailability(dayYmd, staffId),
  ]);
  const move = ((all ?? []) as any[]).filter((b) => b.status === 'pending' || b.status === 'confirmed');
  const stay = ((all ?? []) as any[]).filter((b) => !(b.status === 'pending' || b.status === 'confirmed'));
  if (!move.length) return { error: 'There is nothing left to move for that team member on that day.' };
  if (move.length > 40) return { error: 'That is too many appointments to move at once.' };
  if (!av.open) return { error: 'That team member is not working that day.' };
  const ms = minutes * 60000;
  const mm = (iso: string) => minutesOfDay(iso, tz);
  const parts = (b: any, by = 0) => busyParts(0, Math.round((Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60000), parseGaps(b.gaps)).map((p) => ({ s: Date.parse(b.starts_at) + p.s * 60000 + by, e: Date.parse(b.starts_at) + p.e * 60000 + by }));
  for (const b of move) {
    const ne = new Date(new Date(b.ends_at).getTime() + ms);
    const who = firstName(b.clients?.name, 'A client');
    if (mm(ne.toISOString()) > av.to || ymdOf(ne.toISOString(), tz) !== dayYmd) return { error: `${who}'s appointment would finish after closing (${time12(ne.toISOString(), tz)}). Move or cancel it first, or choose a shorter delay.` };
    const then = parts(b, ms);
    if (hit(then, (blocks ?? []).map((k: any) => ({ s: Date.parse(k.starts_at), e: Date.parse(k.ends_at) })))) return { error: `${who}'s new time would land on blocked time. Remove the block first or choose a different delay.` };
    if (hit(then, stay.flatMap((o) => parts(o)))) return { error: `${who}'s new time would clash with an appointment that is already under way.` };
  }
  const { error } = await sb.rpc('shift_bookings', { p_ids: move.map((b) => b.id), p_minutes: minutes });
  if (error) return { error: friendly(error.message) };
  let told = 0, noContact = 0, failed = 0;
  if (tell) {
    const stylist = firstName(st?.name, 'Your team member');
    for (const b of [...move].reverse()) {
      const c = b.clients;
      if (!c || (!c.email && !c.phone)) { noContact++; continue; }
      const svc = ((b.booking_services ?? []) as any[]).map((l) => l.services?.name).filter(Boolean).join(' + ') || 'appointment';
      const text = `Hi ${firstName(c.name, 'there')}, ${stylist} is running about ${minutes} minutes late today. Your ${svc} is now at ${time12(new Date(new Date(b.starts_at).getTime() + ms).toISOString(), tz)} instead of ${time12(b.starts_at, tz)}. Sorry about that, and thank you for your patience.`;
      try {
        const th = await ensureThread(salon.id, b.client_id, b.id);
        const r = await sendCustomMessage(salon.id, c, text, undefined, replyUrl(th.token));
        if (!r.ok) { if (th.created) await dropEmptyThread(th.id); failed++; continue; }
        await logStaffMessage(salon.id, th.id, text); told++;
      } catch { failed++; }
    }
  }
  revalidatePath('/calendar'); revalidatePath('/inbox');
  const said = [`${plural(move.length, 'appointment')} moved ${minutes} minutes later`];
  if (tell) said.push(`${plural(told, 'client')} told`);
  if (noContact) said.push(`${noContact} with no email or phone`);
  if (failed) said.push(`${failed} could not be messaged`);
  return { ok: true, note: said.join(', ') };
}

/* ---------- repeat bookings ---------- */
type When = { dayYmd: string; startMin: number };
/** A visit to repeat. The first is the appointment itself; the others are its services done by someone else at the same visit. */
type Visit = { staffId: string; startMin: number; dur: number; gaps: Gap[] };
const MOST_WEEKS = 104, MOST = 25;
const okWhen = (w: When) => /^\d{4}-\d{2}-\d{2}$/.test(w.dayYmd) && Number.isInteger(w.startMin) && w.startMin >= 0 && w.startMin < 1440;

/** The first date that cannot be booked, in words, or ''. */
async function whenProblem(ctx: Ctx, visits: Visit[], list: When[]): Promise<string> {
  if (!visits.length || !list.length || list.length > MOST || !list.every(okWhen)) return 'Choose the dates again.';
  const av = await availability(ctx, visits.map((v) => v.staffId), list.map((w) => w.dayYmd));
  for (const w of list) for (const v of visits) {
    const why = whyNot(av(v.staffId, w.dayYmd), w.startMin + v.startMin - visits[0].startMin, v.dur, v.gaps);
    if (why) return dayInfo(w.dayYmd).short + ': ' + why.charAt(0).toLowerCase() + why.slice(1);
  }
  return '';
}

export type RepeatRow = { dayYmd: string; start: number; /** Why it cannot be booked then, or '' when it can. */ why: string; /** The nearest time that day that does work. */ alt?: number };
/** What repeating a visit every few weeks would book: each date, whether it is free, and the nearest other time when it is not. */
export async function repeatPlan(visits: Visit[], dayYmd: string, every: number, more: number): Promise<{ rows: RepeatRow[]; error?: string }> {
  const ctx = await requireCtx(), tz = ctx.salon.timezone;
  if (!visits.length || visits.length > 12 || !okWhen({ dayYmd, startMin: visits[0].startMin }) || ![every, more].every(Number.isInteger) || every < 1 || more < 1 || more > MOST || every * more > MOST_WEEKS) return { rows: [], error: 'Choose how often and how many.' };
  const now = new Date(), today = ymdOf(now, tz), mins = minutesOfDay(now, tz), main = visits[0];
  const days: string[] = [];
  // Repeating something from a while ago carries on from today.
  for (let k = 1; days.length < more && k < 600; k++) { const d = addDaysYmd(dayYmd, k * every * 7); if (d > today || (d === today && main.startMin > mins)) days.push(d); }
  const [av, { data: st }] = await Promise.all([availability(ctx, visits.map((v) => v.staffId), days), ctx.sb.from('staff').select('id,name').in('id', visits.map((v) => v.staffId))]);
  const first = (id: string) => firstName((st ?? []).find((x) => x.id === id)?.name, 'They');
  const why = (d: string, start: number) => {
    for (const v of visits) {
      const a = av(v.staffId, d), at = start + v.startMin - main.startMin;
      if (a.closedWhy !== undefined) return 'Closed' + (a.closedWhy ? ', ' + a.closedWhy : '');
      if (!a.open) return first(v.staffId) + " isn't working";
      if (at < a.from || at + v.dur > a.to) return first(v.staffId) + " isn't working then";
      if (hit(busyParts(at, at + v.dur, v.gaps), a.busy)) return first(v.staffId) + ' is booked then';
    }
    return '';
  };
  return { rows: days.map((d) => {
    const w = why(d, main.startMin); if (!w) return { dayYmd: d, start: main.startMin, why: '' };
    const a = av(main.staffId, d);
    const alt = a.open ? startTimes(a.from, a.to, a.waits, 15).filter((t) => Math.abs(t - main.startMin) <= 240 && (d > today || t > mins)).sort((x, y) => Math.abs(x - main.startMin) - Math.abs(y - main.startMin)).find((t) => !why(d, t)) : undefined;
    return { dayYmd: d, start: main.startMin, why: w, alt };
  }) };
}

/** Book an appointment that is already on the calendar again on these dates, linked to it. With `tell` the client gets one email with all of them. */
export async function repeatBooking(id: string, list: When[], tell: boolean): Promise<R> {
  const ctx = await requireCtx(), { sb, salon } = ctx;
  const { data: b } = await sb.from('bookings').select('staff_id,starts_at,ends_at,gaps,clients(name)').eq('id', id).maybeSingle();
  if (!b) return { error: 'That appointment no longer exists.' };
  const dur = Math.round((Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60000);
  const why = await whenProblem(ctx, [{ staffId: b.staff_id, startMin: 0, dur, gaps: parseGaps(b.gaps) }], list); if (why) return { error: why };
  const { error } = await sb.rpc('repeat_booking', { p_booking: id, p_starts: list.map((w) => zonedToUtc(w.dayYmd, hhmm(w.startMin), salon.timezone).toISOString()), p_tell: tell });
  if (error) return { error: friendly(error.message) };
  sendSoon();
  revalidatePath('/calendar');
  return { ok: true, note: `${firstName((b.clients as any)?.name, 'The client')} booked ${list.length === 1 ? 'one more time' : list.length + ' more times'}` };
}

export type SeriesDate = { id: string; dayYmd: string; start: number; status: string };
/** Every appointment in a repeat that is still standing, first to last. */
export async function loadSeries(seriesId: string): Promise<SeriesDate[]> {
  const { sb, salon } = await requireCtx();
  const { data } = await sb.from('bookings').select('id,starts_at,status').eq('series_id', seriesId).not('status', 'in', '(cancelled,no_show)').order('starts_at').limit(500);
  return ((data ?? []) as any[]).map((x) => ({ id: x.id, dayYmd: ymdOf(x.starts_at, salon.timezone), start: minutesOfDay(x.starts_at, salon.timezone), status: x.status }));
}
