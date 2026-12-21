import type { Metadata } from 'next';
import { LegalPage } from '@/components/HomeView';
import { hasSession } from '@/lib/signed-in';
import { isMobileRequest } from '@/lib/device';
import { share } from '@/lib/site';
import { LEGAL_UPDATED, TERMS } from '@/lib/legal-content';

export const metadata: Metadata = {
  title: 'Terms of service',
  description: 'The terms for salons, spas and barbers using Blooma booking software in New Zealand.',
  ...share('Terms of service · Blooma', 'The terms for salons, spas and barbers using Blooma booking software in New Zealand.', '/terms'),
  robots: { index: true, follow: true },
  alternates: { canonical: '/terms' },
};

export default async function Page() {
  return <LegalPage updated={LEGAL_UPDATED} dash={(await hasSession()) ? '/calendar' : null} mobile={await isMobileRequest()} title="Terms of service" intro="These terms cover your business’s use of Blooma, the booking software for salons, spas and barbers in New Zealand." sections={TERMS} />;
}
