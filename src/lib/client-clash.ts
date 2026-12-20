import 'server-only';
import { busyParts, hit, parseGaps, type Gap } from '@/lib/gaps';
import { clock12 } from '@/lib/display';
import { minutesOfDay } from '@/lib/format';
import { supabaseAdmin } from '@/lib/supabase/admin';

const LIVE = ['pending', 'confirmed', 'checked_in', 'in_progress'];

/**
 * A client cannot be in two chairs at once. Returns their other booking that overlaps this visit, if any.
 * Processing time does not count on either side: while a colour develops the client can be seen by someone else.
 */
export async function clientClash(clientId: string, start: Date, end: Date, gaps: Gap[] = [], ignore: string[] = []): Promise<{ id: string; startsAt: string; staff: string; what: string } | null> {
  const { data } = await supabaseAdmin().from('bookings').select('id,starts_at,ends_at,gaps,status,staff(name),booking_services(services(name))')
    .eq('client_id', clientId).in('status', LIVE).lt('starts_at', end.toISOString()).gt('ends_at', start.toISOString());
  const t0 = start.getTime(), mins = (d: Date | string) => Math.round((new Date(d).getTime() - t0) / 60000);
  const mine = busyParts(0, mins(end), gaps);
  for (const b of (data ?? []) as any[]) {
    if (ignore.includes(b.id)) continue;
    const theirs = busyParts(mins(b.starts_at), mins(b.ends_at), parseGaps(b.gaps));
    if (hit(mine, theirs)) return { id: b.id, startsAt: b.starts_at, staff: b.staff?.name ?? '', what: ((b.booking_services ?? []) as any[]).map((x) => x.services?.name).filter(Boolean).join(' + ') };
  }
  return null;
}

/** The clash in words for the team, e.g. "Jo already has Balayage with Sarah at 1:30pm." */
export const clashText = (name: string, c: { startsAt: string; staff: string; what: string }, tz: string) =>
  `${name.trim().split(/\s+/)[0] || 'This client'} already has ${c.what || 'an appointment'}${c.staff ? ' with ' + c.staff.trim().split(/\s+/)[0] : ''} at ${clock12(minutesOfDay(c.startsAt, tz))}.`;
