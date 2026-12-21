import type { Metadata } from 'next';
import { LegalPage } from '@/components/HomeView';
import { hasSession } from '@/lib/signed-in';
import { isMobileRequest } from '@/lib/device';
import { share } from '@/lib/site';
import { PRIVACY_UPDATED, PRIVACY } from '@/lib/legal-content';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'How Blooma collects, uses and protects personal information for salons, spas and barbers in New Zealand and their clients.',
  ...share('Privacy policy · Blooma', 'How Blooma collects, uses and protects personal information for salons, spas and barbers in New Zealand and their clients.', '/privacy'),
  robots: { index: true, follow: true },
  alternates: { canonical: '/privacy' },
};

export default async function Page() {
  return <LegalPage updated={PRIVACY_UPDATED} dash={(await hasSession()) ? '/calendar' : null} mobile={await isMobileRequest()} title="Privacy policy" intro="This policy explains what personal information Blooma collects, how we use it and the choices you have, under the New Zealand Privacy Act 2020." sections={PRIVACY} />;
}
