import type { Metadata } from 'next';
import { LegalView } from '@/components/LegalView';
import { TERMS } from '@/lib/legal-content';

export const metadata: Metadata = {
  title: 'Terms of service',
  description: 'The terms for salons, spas and barbers using Blooma booking software in New Zealand.',
  robots: { index: true, follow: true },
  alternates: { canonical: '/terms' },
};

export default function Page() {
  return <LegalView title="Terms of service" intro="These terms cover your business’s use of Blooma, the booking software for salons, spas and barbers in New Zealand." sections={TERMS} />;
}
