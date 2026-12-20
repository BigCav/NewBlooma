import 'server-only';
import { clock12, duration, makeMoney } from '@/lib/display';
import { dayInfo } from '@/lib/cal';
import { publicStatus } from '@/app/manage/[token]/shared';
import { minutesOfDay, ymd } from '@/lib/format';
import { supabaseAdmin } from '@/lib/supabase/admin';
import type { BookingRow } from '@/app/b/[slug]/account/AccountView';

type SalonLite = { id: string; timezone: string; currency: string | null; name?: string; slug?: string };
const esc = (email: string) => email.replace(/[%_]/g, '\\$&');

/**
 * A signed-in customer's upcoming and past visits, matched through their email. With a salon, only that salon's (the salon page);
 * without one, every salon on Blooma they have booked with (their account). Upcoming ones carry a manage link.
 */
export async function loadClientVisits(salon: SalonLite | null, email: string): Promise<{ upcoming: BookingRow[]; past: BookingRow[] }> {
  const sb = supabaseAdmin();
  let q = sb.from('clients').select('id,salon_id,salons(id,name,slug,timezone,currency)').ilike('email', esc(email)).limit(50);
  if (salon) q = q.eq('salon_id', salon.id);
  const { data: cls } = await q;
  const salonOf = new Map<string, SalonLite>();
  for (const c of (cls ?? []) as any[]) if (c.salons) salonOf.set(c.id, c.salons as SalonLite);
  const ids = [...salonOf.keys()];
  const { data: bks } = ids.length
    ? await sb.from('bookings').select('id,salon_id,client_id,starts_at,status,staff(name),booking_services(price_cents,duration_min,service_id,services(name))').in('client_id', ids).order('starts_at', { ascending: false }).limit(60)
    : { data: [] as any[] };
  const now = new Date();
  const live = (bks ?? []).filter((b: any) => ['pending', 'confirmed'].includes(b.status) && new Date(b.starts_at) > now);
  // Once the salon has checked a client in, the visit stays on the list but can no longer be changed or cancelled.
  const inProgress = (bks ?? []).filter((b: any) => ['checked_in', 'in_progress'].includes(b.status) && Math.abs(now.getTime() - new Date(b.starts_at).getTime()) < 18 * 3600e3);
  // Each upcoming booking links to the same manage page the emails use; make a link if an older booking has none.
  const tokens = new Map<string, string>();
  if (live.length) {
    const { data: ts } = await sb.from('booking_tokens').select('booking_id,token,expires_at').eq('purpose', 'manage_booking').in('booking_id', live.map((b: any) => b.id));
    for (const t of ts ?? []) if (new Date(t.expires_at) > now) tokens.set(t.booking_id!, t.token);
    for (const b of live as any[]) {
      if (tokens.has(b.id)) continue;
      const { data: made } = await sb.from('booking_tokens').insert({ salon_id: b.salon_id, purpose: 'manage_booking', booking_id: b.id, expires_at: new Date(new Date(b.starts_at).getTime() + 30 * 864e5).toISOString() }).select('token').single();
      if (made) tokens.set(b.id, made.token);
    }
  }
  const liveIds = new Set(live.map((b: any) => b.id));
  const toRow = (b: any): BookingRow => {
    const sl = salonOf.get(b.client_id) ?? salon!, tz = sl.timezone, money = makeMoney(sl.currency || 'NZD');
    const thisYear = ymd(now, tz).slice(0, 4);
    const day = ymd(b.starts_at, tz), dayText = dayInfo(day).full + (day.slice(0, 4) === thisYear ? '' : ' ' + day.slice(0, 4));
    const st = publicStatus(b.status);
    const items = (b.booking_services as any[]).map((x) => x.services?.name as string).filter(Boolean);
    const cents = (b.booking_services as any[]).reduce((a, x) => a + x.price_cents, 0), mins = (b.booking_services as any[]).reduce((a, x) => a + x.duration_min, 0);
    return {
      id: b.id, date: dayText, when: `${dayText}, ${clock12(minutesOfDay(b.starts_at, tz))}`, what: items.join(' + '), who: b.staff?.name ?? '',
      meta: `${duration(mins)}, ${money(cents)}`, price: money(cents), status: b.status, statusLabel: st.label, statusTone: st.tone,
      manage: liveIds.has(b.id) && tokens.get(b.id) ? `/manage/${tokens.get(b.id)}` : null, again: (b.booking_services as any[]).find((x) => x.service_id)?.service_id ?? null,
      salon: sl.name ?? '', slug: sl.slug ?? '',
    };
  };
  return { upcoming: [...inProgress.slice().reverse(), ...live.slice().reverse()].map(toRow), past: (bks ?? []).filter((b: any) => b.status === 'completed').slice(0, 12).map(toRow) };
}
