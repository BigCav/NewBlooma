import type { ReactNode } from 'react';
import { unstable_cache } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { StepsHintProvider } from './hint';

// How many steps a booking opens with for each service, counted as the booking steps count them (firstSteps in BookFlow): services,
// extras when the service has any, the team member unless only one person does it, then time, details and summary. Only services
// that differ from the usual 5 are listed. Kept for a minute, so opening a booking costs no extra wait.
const stepsFor = unstable_cache(async (slug: string): Promise<Record<string, number>> => {
  const sb = supabaseAdmin();
  const { data: salon } = await sb.from('salons').select('id').eq('slug', slug).maybeSingle();
  if (!salon) return {};
  const [{ data: services }, { data: staff }] = await Promise.all([
    sb.from('services').select('id,is_addon').eq('salon_id', salon.id).eq('active', true).eq('online_bookable', true),
    sb.from('staff').select('id').eq('salon_id', salon.id).eq('active', true).eq('online_bookable', true),
  ]);
  const all = services ?? [];
  const staffIds = (staff ?? []).map((t) => t.id);
  const extraIds = all.filter((s) => s.is_addon).map((s) => s.id);
  const [{ data: links }, { data: extraLinks }] = await Promise.all([
    staffIds.length ? sb.from('service_staff').select('staff_id,service_id').in('staff_id', staffIds) : Promise.resolve({ data: [] as { staff_id: string; service_id: string }[] }),
    extraIds.length ? sb.from('service_addons').select('service_id').in('addon_id', extraIds) : Promise.resolve({ data: [] as { service_id: string }[] }),
  ]);
  const withExtras = new Set((extraLinks ?? []).map((l) => l.service_id as string));
  const out: Record<string, number> = {};
  for (const s of all.filter((x) => !x.is_addon)) {
    const able = (links ?? []).filter((l) => l.service_id === s.id).length;
    if (!able) continue; // nobody can do it, so the booking does not open on it
    const n = 4 + (withExtras.has(s.id) ? 1 : 0) + (able === 1 ? 0 : 1);
    if (n !== 5) out[s.id] = n;
  }
  return out;
}, ['book-opening-steps'], { revalidate: 60 });

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const steps = await stepsFor(slug).catch(() => ({} as Record<string, number>));
  return <StepsHintProvider steps={steps}>{children}</StepsHintProvider>;
}
