import { supabaseAdmin } from '@/lib/supabase/admin';
import { CardText, PublicCard } from '@/app/b/[slug]/PublicCard';
import { ReviewView } from './ReviewView';
import { salonHead } from '@/lib/salon-head';
import { dayInfo } from '@/lib/cal';
import { time12, ymd } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Leave a review', robots: { index: false } };

export default async function Review({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sb = supabaseAdmin();
  const { data: t } = await sb.from('booking_tokens').select('booking_id,salon_id,expires_at,used_at').eq('token', token).eq('purpose', 'review').maybeSingle();
  if (!t || t.used_at || new Date(t.expires_at) < new Date()) return <PublicCard title="This link is no longer available"><CardText>This review link has already been used or has expired.</CardText></PublicCard>;
  const [head, { data: b }] = await Promise.all([
    salonHead(sb, t.salon_id),
    sb.from('bookings').select('starts_at,staff(name),booking_services(services(name))').eq('id', t.booking_id!).single(),
  ]);
  if (!head) return <PublicCard title="This link is not available"><CardText>Please contact the salon.</CardText></PublicCard>;
  const v = b as any;
  const visit = v ? { day: dayInfo(ymd(v.starts_at, head.tz)).full, time: time12(v.starts_at, head.tz), staff: v.staff?.name ?? '', services: (v.booking_services ?? []).map((x: any) => x.services?.name).filter(Boolean).join(', ') } : null;
  return <ReviewView token={token} head={head} visit={visit} />;
}
