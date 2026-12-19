// A private preview of what a Hamilton salon's Blooma page could look like, made before the salon signed up.
// Data is static (src/lib/demo-salons.ts), nothing touches the database, the address is unguessable, it is never indexed or listed,
// and Book only opens a note saying it is a preview. Delete this folder and that file to remove every preview.
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { makeMoney } from '@/lib/display';
import { DEMO_SALONS } from '@/lib/demo-salons';
import { ProfileView } from '../../b/[slug]/ProfileView';

export const dynamic = 'force-dynamic';
const TZ = 'Pacific/Auckland';
const find = (key: string) => DEMO_SALONS.find((d) => d.key === key);

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const d = find((await params).key);
  const robots = { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } };
  return { title: d ? `${d.name}: preview` : 'Preview', description: 'A private Blooma preview.', robots, referrer: 'no-referrer' };
}

export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const d = find(key);
  if (!d) notFound();
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (t: string) => parts.find((x) => x.type === t)?.value ?? '';
  const today = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(get('weekday'));
  const nowMin = Number(get('hour')) * 60 + Number(get('minute'));
  const money = makeMoney('NZD');
  const services = d.services.map((s, i) => ({ id: 's' + i, name: s.name, desc: s.desc, cat: s.cat, dur: s.dur, price: (s.from ? 'From ' : '') + money(s.cents) }));
  const team = d.team.map((t, i) => ({ id: 't' + i, name: t.name, role: t.role, photo: null, bio: '', svc: [], rating: { avg: 0, count: 0 }, reviews: [] }));
  return <ProfileView photos={[]} reviews={[]} rating={{ avg: 0, count: 0, dist: [0, 0, 0, 0, 0] }} slug={key} name={d.name} headline={d.name}
    intro={`Book your next visit with ${d.name} online, any time, with the team member you like and a time that suits you.`}
    about="" address={d.address} phone="" email="" services={services} cats={d.cats} team={team} hours={d.hours ?? Array(7).fill(null)}
    today={today} nowMin={nowMin} cancel="24 hours" bookable next={null} account={null} visits={{ upcoming: [], past: [] }}
    demo={{ home: `/demo/${key}`, hoursKnown: !!d.hours }} />;
}
