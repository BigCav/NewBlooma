import type { Metadata } from 'next';
import { guidesMetadata, GuidesPage } from '@/lib/seo-routes';

export const metadata: Metadata = guidesMetadata();
export default function Page() { return <GuidesPage />; }
