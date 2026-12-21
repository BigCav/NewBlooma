import type { Metadata } from 'next';
import { HomeView } from '@/components/HomeView';
import { JsonLd } from '@/components/JsonLd';
import { hasSession } from '@/lib/signed-in';
import { isMobileRequest } from '@/lib/device';
import { LANDING_FAQ, faqJsonLd } from '@/lib/marketing-content';
import { graph, organization, software, website } from '@/lib/schema';
import { share } from '@/lib/site';

const title = 'Blooma: Salon, Spa and Barber Booking Software in New Zealand';
const description = 'Calendar, online booking, reminders and checkout in one simple app for salons, spas and barbers in New Zealand. $24 + GST a month solo, $19 + GST per stylist for teams. No contract.';
export const metadata: Metadata = {
  title: { absolute: title }, description,
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  ...share(title, description, '/'),
};

export default async function Home() {
  // Signed-in owners can still see the home page; the header offers a way back to the dashboard.
  return <>
    <JsonLd data={graph(organization(), website(), software(), faqJsonLd(LANDING_FAQ))} />
    <HomeView dash={(await hasSession()) ? '/calendar' : null} mobile={await isMobileRequest()} />
  </>;
}
