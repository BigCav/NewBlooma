import type { Metadata } from 'next';
import { LegalView } from '@/components/LegalView';
import { PRIVACY } from '@/lib/legal-content';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'How Blooma collects, uses and protects personal information for salons, spas and barbers in New Zealand and their clients.',
  robots: { index: true, follow: true },
  alternates: { canonical: '/privacy' },
};

export default function Page() {
  return <LegalView title="Privacy policy" intro="This policy explains what personal information Blooma collects, how we use it and the choices you have, under the New Zealand Privacy Act 2020." sections={PRIVACY} />;
}
