import { makeMoney } from '@/lib/display';
import { dayInfo } from '@/lib/cal';
import { ymd } from '@/lib/format';
import { notFound } from 'next/navigation';
import { currentClient } from '@/lib/client-auth';
import { loadClientVisits } from '@/lib/client-visits';
import { getPublicSalon, nextAvailableLabel } from '@/lib/public';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { ProfileView } from './ProfileView';
import { JsonLd } from '@/components/JsonLd';
import { SITE_URL, share } from '@/lib/site';

// The demo salon is a made-up business, so search engines are asked to leave it out.
const DEMO_SLUG = 'blooma-demo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const d = await getPublicSalon((await params).slug);
  if (!d) return { title: 'Salon' };
  const s = d.salon as { name: string; headline?: string | null; intro?: string | null; address?: string | null };
  const description = (s.headline || s.intro || `Book online at ${s.name}${s.address ? ', ' + s.address : ''}.`).slice(0, 300);
  const slug = (await params).slug;
  // The salon's first portfolio photo is its share picture; without one, Blooma's own.
  const { data: ph } = await supabaseAdmin().from('salon_photos').select('url').eq('salon_id', (d.salon as { id: string }).id).order('sort').order('created_at').limit(1);
  const img = ph?.[0]?.url ? { url: ph[0].url as string, alt: s.name } : undefined;
  // A salon's public page may be found in search, so clients can book from Google.
  return {
    title: `${s.name}: book online`, description, alternates: { canonical: `/b/${slug}` },
    robots: slug === DEMO_SLUG ? { index: false, follow: true } : { index: true, follow: true },
    ...share(`${s.name}: book online`, description, `/b/${slug}`, img),
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await getPublicSalon(slug);
  if (!d) notFound();
  const { salon, settings } = d;
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: salon.timezone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (t: string) => parts.find((x) => x.type === t)?.value ?? '';
  const today = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(get('weekday'));
  const nowMin = Number(get('hour')) * 60 + Number(get('minute'));
  const hours = Array.from({ length: 7 }, (_, i) => {
    const h = d.hours.find((x: any) => x.weekday === i) as any;
    return h && h.is_open ? { from: String(h.open_time).slice(0, 5), to: String(h.close_time).slice(0, 5) } : null;
  });
  const money = makeMoney(salon.currency || 'NZD');
  const catName = (id: string | null) => d.cats.find((c) => c.id === id)?.name ?? 'Other';
  const services = d.services.map((s) => ({ id: s.id, name: s.name, desc: s.description ?? '', cat: catName(s.category_id), dur: s.duration_min, price: money(s.price_cents) }));
  const addons = d.addons.map((s) => ({ id: s.id, name: s.name, desc: s.description ?? '', cat: catName(s.category_id), dur: s.duration_min, price: money(s.price_cents), parents: s.parents }));
  const cats = d.cats.map((c) => c.name).filter((n) => services.some((s) => s.cat === n));
  if (services.some((s) => s.cat === 'Other')) cats.push('Other');
  const cancel = ({ '2h': '2 hours', '24h': '24 hours', '48h': '48 hours' } as Record<string, string>)[settings.free_cancel_before] ?? '24 hours';
  const next = settings.online_booking ? await nextAvailableLabel(salon.id, salon.timezone).catch(() => null) : null;
  const me = await currentClient(salon.id).catch(() => null);
  const visits = me ? await loadClientVisits(salon, me.email).catch(() => ({ upcoming: [], past: [] })) : { upcoming: [], past: [] };
  const { data: ph } = await supabaseAdmin().from('salon_photos').select('url').eq('salon_id', salon.id).order('sort').order('created_at').limit(5);
  const { data: rv } = await supabaseAdmin().from('reviews').select('staff_id,stars,body,reply,created_at,reviewer_name,clients(name)').eq('salon_id', salon.id).order('created_at', { ascending: false }).limit(200);
  const thisYear = ymd(new Date(), salon.timezone).slice(0, 4);
  const allRv = (rv ?? []) as any[];
  const shape = (r: any) => {
    const parts = String(r.reviewer_name || r.clients?.name || 'Client').trim().split(/\s+/);
    const rd = ymd(r.created_at, salon.timezone), di = dayInfo(rd);
    return { name: parts[0] + (parts[1] ? ' ' + parts[1][0].toUpperCase() + '.' : ''), stars: r.stars as number, text: String(r.body ?? ''), reply: String(r.reply ?? ''), date: di.num + ' ' + di.month.slice(0, 3) + (rd.slice(0, 4) === thisYear ? '' : ' ' + rd.slice(0, 4)) };
  };
  const reviews = allRv.slice(0, 6).map(shape);
  const rating = { avg: allRv.length ? allRv.reduce((a, r) => a + r.stars, 0) / allRv.length : 0, count: allRv.length, dist: [5, 4, 3, 2, 1].map((k) => allRv.filter((r) => r.stars === k).length) };
  // Each team member's own services and reviews, for their profile sheet.
  const svcIds = new Set(services.map((s) => s.id));
  const team = d.team.map((t) => {
    const mine = allRv.filter((r) => r.staff_id === t.id);
    return { id: t.id, name: t.name, role: t.role_title, photo: t.photo_url ?? null, bio: (t.bio ?? '').trim(), svc: d.links.filter((l) => l.staff_id === t.id && svcIds.has(l.service_id)).map((l) => l.service_id), rating: { avg: mine.length ? mine.reduce((a, r) => a + r.stars, 0) / mine.length : 0, count: mine.length }, reviews: mine.slice(0, 4).map(shape) };
  });
  // The salon's business details for search engines: name, address, phone, hours and the booking page.
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const biz = {
    '@context': 'https://schema.org', '@type': 'BeautySalon', '@id': `${SITE_URL}/b/${slug}#business`, name: salon.name, url: `${SITE_URL}/b/${slug}`,
    ...(salon.intro || salon.headline ? { description: salon.intro || salon.headline } : {}),
    ...(salon.phone ? { telephone: salon.phone } : {}),
    ...(salon.address ? { address: { '@type': 'PostalAddress', streetAddress: salon.address, addressCountry: 'NZ' } } : {}),
    ...(ph?.length ? { image: ph.map((x) => x.url as string) } : {}),
    openingHoursSpecification: hours.flatMap((h, i) => (h ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[i], opens: h.from, closes: h.to }] : [])),
    potentialAction: { '@type': 'ReserveAction', target: `${SITE_URL}/b/${slug}` },
  };
  return <><JsonLd data={biz} /><ProfileView addons={addons} photos={(ph ?? []).map((x) => x.url as string)} reviews={reviews} rating={rating} slug={slug} name={salon.name} headline={salon.headline || salon.name} intro={salon.intro || 'Book your next visit online in under a minute, with the team member you like and a time that suits you.'}
    about={salon.about || ''} address={salon.address || ''} phone={salon.phone || ''} email={salon.email || ''}
    services={services} cats={cats} team={team} hours={hours} today={today} nowMin={nowMin} cancel={cancel} bookable={settings.online_booking} next={next} account={me ? { name: me.name, email: me.email, phone: me.phone } : null} visits={visits} /></>;
}
