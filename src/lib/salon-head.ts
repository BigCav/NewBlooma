// What the header of a salon's customer page needs (its name, suburb and whether it is open now), for the pages opened from a link.
import { areaOf } from '@/app/b/[slug]/parts';
import { dayInfo } from '@/lib/cal';
import { clockStr } from '@/lib/display';
import { minutesOfDay, ymd } from '@/lib/format';

export type SalonHead = { slug: string; name: string; area: string; open: { now: boolean; title: string } | null };
type Hours = ({ from: string; to: string } | null)[];

export function openState(hours: Hours, tz: string): SalonHead['open'] {
  if (!hours.some(Boolean)) return null;
  const t = hours[dayInfo(ymd(new Date(), tz)).wd], at = minutesOfDay(new Date().toISOString(), tz);
  const min = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  const now = !!t && at >= min(t.from) && at < min(t.to);
  return { now, title: now ? 'Open today until ' + clockStr(t!.to) : 'Closed now' };
}

export async function salonHead(sb: any, salonId: string): Promise<(SalonHead & { tz: string }) | null> {
  const [{ data: s }, { data: hrs }] = await Promise.all([
    sb.from('salons').select('name,slug,address,timezone').eq('id', salonId).single(),
    sb.from('opening_hours').select('weekday,is_open,open_time,close_time').eq('salon_id', salonId),
  ]);
  if (!s) return null;
  const hours = Array.from({ length: 7 }, (_, i) => {
    const h = (hrs ?? []).find((x: any) => x.weekday === i) as any;
    return h && h.is_open ? { from: String(h.open_time).slice(0, 5), to: String(h.close_time).slice(0, 5) } : null;
  });
  return { slug: s.slug, name: s.name, area: areaOf(s.address ?? ''), open: openState(hours, s.timezone), tz: s.timezone };
}
