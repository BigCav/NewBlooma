'use server';
import { flushOutbox, requeue } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { allow, clientIp } from '@/lib/rate-limit';
import { minutesOfDay } from '@/lib/format';
import { CANCEL_HOURS, policyInfo } from './shared';
import { busyParts, hit, parseGaps } from '@/lib/gaps';
import { clientClash } from '@/lib/client-clash';

const LIVE = ['pending', 'confirmed', 'checked_in', 'in_progress'];

async function load(token: string) {
  const sb = supabaseAdmin();
  const { data: t } = await sb.from('booking_tokens').select('booking_id,expires_at').eq('token', token).eq('purpose', 'manage_booking').maybeSingle();
  if (!t || new Date(t.expires_at) < new Date()) return null;
  const { data: b } = await sb.from('bookings').select('id,salon_id,staff_id,client_id,status,starts_at,ends_at,gaps,booking_services(service_id)').eq('id', t.booking_id!).single();
  return b ? { sb, b } : null;
}

/** Open start times on one day for moving this appointment (the appointment's own slot counts as free). */
export async function manageSlots(token: string, date: string): Promise<{ slots: { iso: string; min: number }[]; error?: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { slots: [] };
  if (!(await allow('mslots:' + (await clientIp()), 240, 600))) return { slots: [], error: 'Too many requests from here for now. Please try again in a few minutes.' };
  const l = await load(token); if (!l) return { slots: [], error: 'This link has expired.' };
  const { sb, b } = l;
  const { data: salon } = await sb.from('salons').select('timezone').eq('id', b.salon_id).single();
  const { data, error } = await sb.rpc('available_slots_excluding', { p_salon: b.salon_id, p_service_ids: (b.booking_services as any[]).map((x) => x.service_id), p_staff: b.staff_id, p_from: date, p_to: date, p_mode: 'public', p_step: 15, p_exclude: b.id });
  if (error) return { slots: [], error: 'Could not load times. Please try again.' };
  // Leave out times when this client is already in another chair (their other bookings, here or at the same salon).
  const len = Math.round((new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime()) / 60000);
  const mine = (b as any).client_id ? ((await sb.from('bookings').select('id,starts_at,ends_at,gaps').eq('client_id', (b as any).client_id).in('status', LIVE).neq('id', b.id)
    .lt('starts_at', new Date(new Date(date + 'T00:00:00Z').getTime() + 2 * 864e5).toISOString()).gt('ends_at', new Date(new Date(date + 'T00:00:00Z').getTime() - 864e5).toISOString())).data ?? []) : [];
  const gaps = parseGaps(b.gaps as any);
  const free = (iso: string) => {
    const t0 = new Date(iso).getTime(), m = (d: string) => Math.round((new Date(d).getTime() - t0) / 60000);
    const me = busyParts(0, len, gaps);
    return !mine.some((o: any) => hit(me, busyParts(m(o.starts_at), m(o.ends_at), parseGaps(o.gaps))));
  };
  return { slots: (data ?? []).filter((r: any) => free(r.starts_at)).map((r: any) => ({ iso: r.starts_at as string, min: minutesOfDay(r.starts_at, salon!.timezone) })) };
}

export async function moveBooking(token: string, startsAtIso: string): Promise<{ error?: string; free?: boolean; deadline?: string }> {
  if (!(await allow('move:' + (await clientIp()), 30, 3600))) return { error: 'Too many changes from here for now. Please try again later.' };
  const l = await load(token); if (!l) return { error: 'This link has expired.' };
  const { sb, b } = l;
  if ((b as any).client_id) {
    const start = new Date(startsAtIso), len = new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime();
    if (!isNaN(start.getTime()) && (await clientClash((b as any).client_id, start, new Date(start.getTime() + len), parseGaps(b.gaps as any), [b.id]))) return { error: 'You already have an appointment at this time. Pick another time.' };
  }
  const { error } = await sb.rpc('client_reschedule', { p_token: token, p_starts_at: startsAtIso });
  if (error) return { error: error.message.includes('slot_unavailable') ? 'That time is no longer free. Pick another.' : error.message.includes('not_reschedulable') ? 'This appointment can no longer be changed.' : 'Could not move your appointment. Please try again.' };
  const [{ data: salon }, { data: st }, { data: cl }] = await Promise.all([sb.from('salons').select('timezone').eq('id', b.salon_id).single(), sb.from('salon_settings').select('free_cancel_before,email_confirmations').eq('salon_id', b.salon_id).single(), sb.from('bookings').select('clients(email)').eq('id', b.id).single()]);
  // The manage link lasts 30 days past the visit, so it follows the new time.
  await sb.from('booking_tokens').update({ expires_at: new Date(new Date(startsAtIso).getTime() + 30 * 864e5).toISOString() }).eq('booking_id', b.id).eq('purpose', 'manage_booking');
  // Tell the client the new time, and send the salon's "moved" email again if an earlier move already used it. Both go now, not with the next scheduled run.
  const email = (cl as any)?.clients?.email as string | undefined;
  if (email && (st as any)?.email_confirmations !== false) await requeue(b.salon_id, b.id, 'booking_moved', email).catch(() => undefined);
  await sb.from('notifications_outbox').update({ status: 'queued', attempts: 0, error: null, sent_at: null, send_after: new Date().toISOString(), created_at: new Date().toISOString() }).eq('booking_id', b.id).eq('template', 'owner_booking_moved').in('status', ['sent', 'skipped']);
  await flushOutbox();
  revalidatePath(`/manage/${token}`);
  return policyInfo(startsAtIso, salon!.timezone, CANCEL_HOURS[st!.free_cancel_before] ?? 24);
}

export async function cancelBooking(token: string, reason: string): Promise<{ error?: string }> {
  const { error } = await supabaseAdmin().rpc('client_cancel', { p_token: token, p_reason: reason.slice(0, 200) });
  if (error) return { error: error.message.includes('not_cancellable') ? 'This appointment can no longer be cancelled.' : 'This link has expired.' };
  await flushOutbox();
  revalidatePath(`/manage/${token}`);
  return {};
}
