import type { Metadata } from 'next';
import { Pricing1View } from '@/components/HomeView';
import { supabaseServer } from '@/lib/supabase/server';
import { isMobileRequest } from '@/lib/device';

// The redesigned pricing page, on trial at /pricing1 before it replaces /pricing. Kept out of search until then.
export const metadata: Metadata = {
  title: 'Pricing',
  description: '$24 + GST a month for one stylist, $19 + GST per stylist a month for teams of two or more. Every feature included.',
  robots: { index: false, follow: true },
};
export const dynamic = 'force-dynamic';

export default async function Page() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  return <Pricing1View dash={user ? '/calendar' : null} mobile={await isMobileRequest()} />;
}
