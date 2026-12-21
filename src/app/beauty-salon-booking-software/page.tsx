import type { Metadata } from 'next';
import { landingMetadata, LandingPage } from '@/lib/seo-routes';

const PATH = '/beauty-salon-booking-software';
export const metadata: Metadata = landingMetadata(PATH);
export default function Page() { return <LandingPage path={PATH} />; }
