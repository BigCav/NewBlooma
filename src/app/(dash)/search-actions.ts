'use server';
import { dayInfo } from '@/lib/cal';
import { bookingRef, duration } from '@/lib/display';
import { byName, byWhen, hasAll, once, readQuery, type Group } from '@/lib/find';
import { dollars, time12, ymd } from '@/lib/format';
import { firstName } from '@/lib/people';
import { requireCtx } from '@/lib/session';
import { PAYMENT_STATUS, STATUS_LABEL } from '@/lib/status';

const SHOW = 5;
const GONE = '(cancelled,no_show)'; // not on the calendar, so there is nothing to open
const BOOKING = 'id,ref_no,starts_at,status,client_id,clients(name),staff(name),booking_services(services(name))';
const SALE = 'id,status,total_cents,created_at,paid_at,staff_id,clients(name),bookings(ref_no),sale_items(label,qty)';

/** Clients, appointments, services and sales that match what was typed. Read as the signed-in person, so only their own salon is searched; a stylist finds the same sales their Sales page shows them. */
export async function searchAll(typed: string): Promise<Group[]> {
  const q = readQuery(String(typed ?? ''));
  if (!q) return [];
  const { sb, salon, staff } = await requireCtx();
  const tz = salon.timezone, now = new Date(), nowIso = now.toISOString(), today = ymd(now, tz);
  const none = Promise.resolve({ data: [] as any[], error: null as { message: string } | null });
  const oops = (...rs: { error: { message: string } | null }[]) => { const e = rs.find((r) => r.error); if (e) throw new Error('search failed'); };

  // A name matches anywhere in it; an email from its start (or anywhere once it looks like one), so "co" does not find every ".com".
  const perWord = (w: string) => `name.ilike.%${w}%,email.ilike.${/[@.]/.test(w) ? '%' : ''}${w}%`;
  const people = () => sb.from('clients').select('id,name,email,phone').order('name').limit(60);
  let every = people();
  if (q.phone) every = every.ilike('phone', `%${q.phone}%`); else for (const w of q.words) every = every.or(perWord(w));
  const [starts, has, some, svc, byRef] = await Promise.all([
    q.phone ? none : people().ilike('name', `${q.text}%`).limit(SHOW + 1),
    every,
    // "mia colour" is a client and a service: no client is called that, so anyone matching a word is a candidate for the appointments below.
    q.words.length > 1 && !q.phone ? people().or(q.words.map(perWord).join(',')) : none,
    sb.from('services').select('id,name,duration_min,price_cents,is_addon,service_categories(name)').eq('active', true).order('name'),
    q.ref === null ? none : sb.from('bookings').select(BOOKING).eq('ref_no', q.ref).not('status', 'in', GONE).limit(1),
  ]);
  oops(starts, has, some, svc, byRef);
  const clients = byName(once([...(starts.data ?? []), ...(has.data ?? [])] as any[]), q.text);
  const services = byName(((svc.data ?? []) as any[]).filter((s) => hasAll(s.name + ' ' + (s.service_categories?.name ?? ''), q.words)), q.text);

  const exact = clients.length > 0, whose = (exact ? clients : ((some.data ?? []) as any[])).map((c) => c.id as string).slice(0, 60);
  const svcIds = services.map((s) => s.id as string), width = exact ? SHOW + 1 : 40;
  const book = () => sb.from('bookings').select(BOOKING).not('status', 'in', GONE);
  // A stylist sees their own sales and any still open, as on the Sales page.
  const till = (cols = SALE) => { const s = sb.from('sales').select(cols); return (staff.app_role === 'stylist' ? s.or(`staff_id.eq.${staff.id},status.eq.pending`) : s).order('created_at', { ascending: false }); };
  const refId = (byRef.data as any[])?.[0]?.id as string | undefined;
  const [next, past, forSvc, sOf, sRef, sItem] = await Promise.all([
    whose.length ? book().in('client_id', whose).gte('starts_at', nowIso).order('starts_at').limit(width) : none,
    whose.length ? book().in('client_id', whose).lt('starts_at', nowIso).order('starts_at', { ascending: false }).limit(width) : none,
    svcIds.length ? sb.from('bookings').select(BOOKING + ',hit:booking_services!inner(service_id)').in('hit.service_id', svcIds).not('status', 'in', GONE).gte('starts_at', nowIso).order('starts_at').limit(SHOW + 1) : none,
    exact ? till().in('client_id', whose).limit(SHOW + 1) : none,
    refId ? till().eq('booking_id', refId).limit(SHOW) : none,
    q.phone || q.ref !== null ? none : till(SALE + ',hit:sale_items!inner(label)').ilike('hit.label', `%${q.text}%`).limit(SHOW + 1),
  ]) as { data: any[] | null; error: { message: string } | null }[];
  oops(next, past, forSvc, sOf, sRef, sItem);

  const day = (iso: string) => { const d = ymd(iso, tz); return { d, text: d === today ? 'Today' : dayInfo(d).short + (d.slice(0, 4) === today.slice(0, 4) ? '' : ' ' + d.slice(0, 4)) }; };
  const names = (b: any) => (b.booking_services as any[]).map((l) => l.services?.name).filter(Boolean).join(' + ');
  const theirs = [...(next.data ?? []), ...(past.data ?? [])].filter((b) => exact || hasAll([b.clients?.name, names(b), b.staff?.name].join(' '), q.words));
  const bookings = [...(byRef.data ?? []) as any[], ...byWhen(once([...theirs, ...(forSvc.data ?? [])]), now.getTime())];
  const sales = [...(sRef.data ?? []), ...once([...(sOf.data ?? []), ...(sItem.data ?? [])]).sort((a, b) => b.created_at.localeCompare(a.created_at))];

  const group = <T extends { id: string }>(key: Group['key'], label: string, list: T[], hit: (x: T) => Omit<Group['hits'][number], 'id'>): Group => {
    const l = once(list);
    return { key, label, more: l.length > SHOW, hits: l.slice(0, SHOW).map((x) => ({ id: x.id, ...hit(x) })) };
  };
  return [
    group('clients', 'Clients', clients, (c: any) => ({ href: `/clients/${c.id}`, title: c.name, sub: [c.phone, c.email].filter(Boolean).join(', ') || 'No phone or email' })),
    group('bookings', 'Appointments', bookings, (b: any) => {
      const at = day(b.starts_at), who = firstName(b.staff?.name, '');
      return { href: `/calendar?d=${at.d}&b=${b.id}`, title: b.clients?.name ?? 'Client', sub: `${names(b) || 'Appointment'}${who ? ' with ' + who : ''}, ${bookingRef(b.ref_no)}`, right: `${at.text}, ${time12(b.starts_at, tz)}`, tag: STATUS_LABEL[b.status] ?? '' };
    }),
    group('services', 'Services', services, (s: any) => ({ href: `/services?s=${s.id}`, title: s.name, sub: [s.service_categories?.name, s.is_addon ? 'Add-on' : '', duration(s.duration_min)].filter(Boolean).join(', '), right: dollars(s.price_cents) })),
    group('sales', 'Sales', sales, (s: any) => {
      const items = s.sale_items as { label: string; qty: number }[], first = items[0];
      return { href: `/sales?sale=${s.id}`, title: s.clients?.name ?? 'Walk-in', sub: `${first ? first.label + (first.qty > 1 ? ` x${first.qty}` : '') + (items.length > 1 ? ` +${items.length - 1} more` : '') : 'Sale'}, ${day(s.paid_at ?? s.created_at).text}`, right: dollars(s.total_cents), tag: PAYMENT_STATUS[s.status as keyof typeof PAYMENT_STATUS]?.label ?? '' };
    }),
  ].filter((g) => g.hits.length);
}
