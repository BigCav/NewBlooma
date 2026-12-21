// Public site details used for search engine and AI search metadata.
// NEXT_PUBLIC_SITE_URL wins when set, then NEXT_PUBLIC_APP_URL (the app's own address, https://blooma.co.nz),
// then Vercel's production domain for this project.
const raw = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://aster-co-red.vercel.app');
export const SITE_URL = raw.replace(/\/+$/, '');
export const SITE_NAME = 'Blooma';
export const SITE_DESCRIPTION = 'Booking software for salons, spas and barbers in New Zealand: calendar, online booking, reminders and checkout in one simple app. $24 + GST a month solo, $19 + GST per stylist for teams.';

/** The picture shown when a Blooma page is shared (Facebook, texts, Slack). */
export const SHARE_IMAGE = { url: '/landing-dashboard.jpg', width: 1920, height: 1200, alt: 'The Blooma calendar showing a day of appointments for the whole team' };

/** Open Graph and Twitter tags for a public page, with the share picture. */
export function share(title: string, description: string, path: string, image: { url: string; width?: number; height?: number; alt?: string } = SHARE_IMAGE) {
  return {
    openGraph: { title, description, url: path, siteName: SITE_NAME, locale: 'en_NZ', type: 'website' as const, images: [image] },
    twitter: { card: 'summary_large_image' as const, title, description, images: [image.url] },
  };
}

/** When the marketing pages were last changed, for the sitemap. */
export const PAGES_UPDATED = '2026-12-21';
