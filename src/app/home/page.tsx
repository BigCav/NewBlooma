import type { Metadata } from 'next';
import { HomeView } from '@/components/HomeView';
import { supabaseServer } from '@/lib/supabase/server';
import { isMobileRequest } from '@/lib/device';

// The redesigned home page, on trial at /home before it replaces /. Kept out of search until then.
export const metadata: Metadata = {
  title: { absolute: 'Blooma: Salon, Spa and Barber Booking Software in New Zealand' },
  description: 'Online booking, a team calendar, reminders and checkout in one simple app for salons, spas and barbers in New Zealand.',
  robots: { index: false, follow: true },
};
export const dynamic = 'force-dynamic';

export default async function Home() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  return <HomeView dash={user ? '/calendar' : null} mobile={await isMobileRequest()} />;
}
