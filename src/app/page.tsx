import type { Metadata } from 'next';
import { LandingView } from '@/components/Marketing';
import { JsonLd } from '@/components/JsonLd';
import { supabaseServer } from '@/lib/supabase/server';
import { clientHome } from '@/lib/session';
import { isMobileRequest } from '@/lib/device';
import { LANDING_FAQ, faqJsonLd } from '@/lib/marketing-content';
import { graph, organization, software, website } from '@/lib/schema';

const title = 'Blooma: Salon, Spa and Barber Booking Software in New Zealand';
const description = 'Calendar, online booking, reminders and checkout in one simple app for salons, spas and barbers in New Zealand. $24 + GST a month solo, $19 + GST per stylist for teams. No contract.';
export const metadata: Metadata = {
  title: { absolute: title }, description,
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: '/', images: [{ url: '/landing-dashboard.jpg', width: 1920, height: 1200, alt: 'The Blooma calendar showing a day of appointments' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/landing-dashboard.jpg'] },
};
export const dynamic = 'force-dynamic';

export default async function Home() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  // Signed-in owners can still see the landing page; the header offers a way back to the dashboard.
  return <>
    <JsonLd data={graph(organization(), website(), software(), faqJsonLd(LANDING_FAQ))} />
    <LandingView dash={user && !clientHome(user.user_metadata) ? '/calendar' : null} mobile={await isMobileRequest()} />
  </>;
}
