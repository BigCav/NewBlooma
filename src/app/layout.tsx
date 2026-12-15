import './globals.css';
import type { Metadata, Viewport } from 'next';
import { AppEnter } from '@/components/Motion';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

// Pages are kept out of search results unless they opt in (home, pricing, Hamilton and public salon pages do),
// so sign-in, dashboard, checkout and client-link pages are never indexed.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  robots: { index: false, follow: false },
  openGraph: { siteName: SITE_NAME, locale: 'en_NZ', type: 'website' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function Root({ children }: { children: React.ReactNode }) {
  return (<html lang="en-NZ"><head><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /><link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap" rel="stylesheet" /></head><body><div id="app" className="enter">{children}</div><AppEnter /></body></html>);
}
