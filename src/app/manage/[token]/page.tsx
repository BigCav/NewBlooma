import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { ymd, minutesOfDay } from '@/lib/format';
import { bookingRef } from '@/lib/display';
import { CardText, PublicCard } from '@/app/b/[slug]/PublicCard';
import { ManageView } from './ManageView';
import { areaOf } from '@/app/b/[slug]/parts';
import { dayInfo } from '@/lib/cal';
import { clockStr } from '@/lib/display';
import { CANCEL_HOURS, policyInfo } from './shared';
import { outstandingForBooking } from '@/lib/forms';
import { calEventFor, icsPath } from '@/lib/booking-cal';
import { googleCalUrl } from '@/lib/ics';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your appointment', robots: { index: false } };

export default async function Manage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sb = supabaseAdmin();
  const { data: t } = await sb.from('booking_tokens').select('booking_id,expires_at').eq('token', token).eq('purpose', 'manage_booking').maybeSingle();
  if (!t || new Date(t.expires_at) < new Date()) return <PublicCard title="This link has expired"><CardText>Please contact the salon to manage your appointment.</CardText></PublicCard>;
  const { data: b } = await sb.from('bookings').select('ref_no,starts_at,ends_at,status,salon_id,staff(name),booking_services(price_cents,duration_min,services(name))').eq('id', t.booking_id!).single();
  if (!b) notFound();
  const [{ data: salon }, { data: st }, { data: hrs }] = await Promise.all([
    sb.from('salons').select('name,slug,address,timezone,currency').eq('id', b.salon_id).single(),
    sb.from('salon_settings').select('free_cancel_before,booking_window').eq('salon_id', b.salon_id).single(),
    sb.from('opening_hours').select('weekday,is_open,open_time,close_time').eq('salon_id', b.salon_id),
  ]);
  const tz = salon!.timezone;
  const hours = Array.from({ length: 7 }, (_, i) => {
    const h = (hrs ?? []).find((x: any) => x.weekday === i) as any;
    return h && h.is_open ? { from: String(h.open_time).slice(0, 5), to: String(h.close_time).slice(0, 5) } : null;
  });
  const items = (b.booking_services as any[]).map((x) => ({ name: x.services.name as string, dur: x.duration_min as number, cents: x.price_cents as number }));
  const canAct = ['pending', 'confirmed'].includes(b.status) && new Date(b.starts_at) > new Date();
  const forms = canAct ? await outstandingForBooking(t.booking_id!).catch(() => null) : null;
  const ev = canAct ? await calEventFor(t.booking_id!, token).catch(() => null) : null;
  const pol = policyInfo(b.starts_at, tz, CANCEL_HOURS[st!.free_cancel_before] ?? 24);
  const today = ymd(new Date(), tz), nowMin = minutesOfDay(new Date().toISOString(), tz), t0 = hours[dayInfo(today).wd];
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  const openNow = !!t0 && nowMin >= toMin(t0.from) && nowMin < toMin(t0.to);
  const open = hours.some(Boolean) ? { now: openNow, title: openNow ? 'Open today until ' + clockStr(t0!.to) : 'Closed now' } : null;
  return <ManageView area={areaOf(salon!.address ?? '')} open={open} bookingRef={bookingRef((b as any).ref_no)} token={token} salonName={salon!.name} slug={salon!.slug} address={salon!.address ?? ''} currency={salon!.currency || 'NZD'} staffName={(b as any).staff?.name ?? ''} status={['pending', 'confirmed'].includes(b.status) && new Date((b as any).ends_at) < new Date() ? 'past' : b.status}
    items={items} startYmd={ymd(b.starts_at, tz)} startMin={minutesOfDay(b.starts_at, tz)} canAct={canAct} free={pol.free} deadline={pol.deadline} hours={hours} today={today} forms={forms ? { names: forms.names, url: forms.url } : null} cal={ev ? { ics: icsPath(token), google: googleCalUrl(ev) } : null} windowDays={({ '1w': 8, '2w': 15, '4w': 29, '8w': 57 } as Record<string, number>)[st!.booking_window] ?? 29} />;
}
