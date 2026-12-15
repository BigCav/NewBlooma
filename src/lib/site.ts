// Public site details used for search engine and AI search metadata.
// NEXT_PUBLIC_SITE_URL wins when set, then NEXT_PUBLIC_APP_URL (the app's own address, https://blooma.co.nz),
// then Vercel's production domain for this project.
const raw = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://aster-co-red.vercel.app');
export const SITE_URL = raw.replace(/\/+$/, '');
export const SITE_NAME = 'Blooma';
export const SITE_DESCRIPTION = 'Booking software for salons, spas and barbers in New Zealand: calendar, online booking, reminders and checkout in one simple app. $24 + GST a month solo, $19 + GST per stylist for teams.';
