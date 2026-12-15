import type { Metadata } from 'next';
import { PricingView } from '@/components/Marketing';
import { JsonLd } from '@/components/JsonLd';
import { supabaseServer } from '@/lib/supabase/server';
import { clientHome } from '@/lib/session';
import { isMobileRequest } from '@/lib/device';
import { PRICING_FAQ, faqJsonLd } from '@/lib/marketing-content';
import { graph, software } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

const description = '$24 + GST a month for one stylist, $19 + GST per stylist a month for teams of two or more. Every feature included. Card payments 2.09% + 20c, or 2.59% + 20c for payWave.';
export const metadata: Metadata = {
  title: 'Pricing', description,
  alternates: { canonical: '/pricing' },
  robots: { index: true, follow: true },
  openGraph: { title: 'Blooma pricing', description, url: '/pricing' },
};

export const dynamic = 'force-dynamic';

export default async function Page() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const crumbs = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL + '/' }, { '@type': 'ListItem', position: 2, name: 'Pricing', item: SITE_URL + '/pricing' }] };
  return <>
    <JsonLd data={graph(software(), crumbs, faqJsonLd(PRICING_FAQ))} />
    <PricingView dash={user && !clientHome(user.user_metadata) ? '/calendar' : null} mobile={await isMobileRequest()} />
  </>;
}
