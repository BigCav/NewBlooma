import type { MetadataRoute } from 'next';
import { LEGAL_UPDATED, PRIVACY_UPDATED } from '@/lib/legal-content';
import { PAGES_UPDATED, SITE_URL } from '@/lib/site';
import { GUIDES, LANDINGS } from '@/lib/seo-pages';
import { supabaseAdmin } from '@/lib/supabase/admin';

// Rebuilt at most once an hour, so new salons appear without a deploy.
export const revalidate = 3600;

const DEMO_SLUG = 'blooma-demo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = PAGES_UPDATED, legal = new Date(LEGAL_UPDATED + ' UTC');
  const site: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: pages, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/pricing`, lastModified: pages, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/salon-software-hamilton`, lastModified: pages, changeFrequency: 'monthly', priority: 0.8 },
    ...LANDINGS.map((l) => ({ url: SITE_URL + l.path, lastModified: pages, changeFrequency: 'monthly' as const, priority: 0.8 })),
    { url: `${SITE_URL}/guides`, lastModified: pages, changeFrequency: 'monthly', priority: 0.6 },
    ...GUIDES.map((g) => ({ url: `${SITE_URL}/guides/${g.slug}`, lastModified: new Date(g.updated + ' UTC'), changeFrequency: 'monthly' as const, priority: 0.6 })),
    { url: `${SITE_URL}/privacy`, lastModified: new Date(PRIVACY_UPDATED + ' UTC'), changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: legal, changeFrequency: 'yearly', priority: 0.3 },
  ];
  // Each salon's public booking page that takes online bookings, so clients can find it in search. The demo salon is left out.
  try {
    const { data } = await supabaseAdmin().from('salons').select('slug, salon_settings!inner(online_booking)').eq('salon_settings.online_booking', true).neq('slug', DEMO_SLUG);
    for (const s of data ?? []) if (s.slug) site.push({ url: `${SITE_URL}/b/${s.slug}`, changeFrequency: 'weekly', priority: 0.6 });
  } catch { /* the site pages still go out if the database can't be read */ }
  return site;
}
