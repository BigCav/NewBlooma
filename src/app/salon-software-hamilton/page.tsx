import type { Metadata } from 'next';
import { HamiltonView } from '@/components/HomeView';
import { JsonLd } from '@/components/JsonLd';
import { hasSession } from '@/lib/signed-in';
import { isMobileRequest } from '@/lib/device';
import { HAMILTON_FAQ, faqJsonLd } from '@/lib/marketing-content';
import { graph, software } from '@/lib/schema';
import { SITE_URL, share } from '@/lib/site';

const title = 'Salon, Spa and Barber Booking Software in Hamilton';
const description = 'Booking software for Hamilton and Waikato salons, spas and barbers: team calendar, online booking, reminders and checkout. $24 + GST a month solo, $19 + GST per stylist for teams.';
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: '/salon-software-hamilton' },
  robots: { index: true, follow: true },
  ...share(`${title} · Blooma`, description, '/salon-software-hamilton'),
};
export default async function Page() {
  const area = { '@type': 'City', name: 'Hamilton', containedInPlace: { '@type': 'AdministrativeArea', name: 'Waikato', containedInPlace: { '@type': 'Country', name: 'New Zealand' } } };
  const crumbs = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL + '/' }, { '@type': 'ListItem', position: 2, name: 'Hamilton', item: SITE_URL + '/salon-software-hamilton' }] };
  return <>
    <JsonLd data={graph(software({ areaServed: area }), crumbs, faqJsonLd(HAMILTON_FAQ))} />
    <HamiltonView dash={(await hasSession()) ? '/calendar' : null} mobile={await isMobileRequest()} />
  </>;
}
