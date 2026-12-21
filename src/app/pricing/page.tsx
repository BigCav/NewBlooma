import type { Metadata } from 'next';
import { Pricing1View } from '@/components/HomeView';
import { JsonLd } from '@/components/JsonLd';
import { hasSession } from '@/lib/signed-in';
import { isMobileRequest } from '@/lib/device';
import { PRICING_FAQ, faqJsonLd } from '@/lib/marketing-content';
import { graph, software } from '@/lib/schema';
import { SITE_URL, share } from '@/lib/site';

const description = '$24 + GST a month for one stylist, $19 + GST per stylist a month for teams of two or more. Every feature included. Card payments 2.09% + 20c, or 2.59% + 20c for payWave.';
export const metadata: Metadata = {
  title: 'Pricing: Salon Booking Software from $19 a Stylist', description,
  alternates: { canonical: '/pricing' },
  robots: { index: true, follow: true },
  ...share('Blooma pricing', description, '/pricing'),
};

export default async function Page() {
  const crumbs = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL + '/' }, { '@type': 'ListItem', position: 2, name: 'Pricing', item: SITE_URL + '/pricing' }] };
  return <>
    <JsonLd data={graph(software(), crumbs, faqJsonLd(PRICING_FAQ))} />
    <Pricing1View dash={(await hasSession()) ? '/calendar' : null} mobile={await isMobileRequest()} />
  </>;
}
