import './globals.css';
import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { AppEnter } from '@/components/Motion';
import { DrawerKeys } from '@/components/DrawerKeys';
import { ToastHost } from '@/components/ToastHost';
import { Press } from '@/components/Press';
import { Fades } from '@/components/Fades';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, SHARE_IMAGE } from '@/lib/site';

// Pages are kept out of search results unless they opt in (home, pricing, Hamilton and public salon pages do),
// so sign-in, dashboard, checkout and client-link pages are never indexed.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  robots: { index: false, follow: false },
  openGraph: { siteName: SITE_NAME, locale: 'en_NZ', type: 'website', images: [SHARE_IMAGE] },
  twitter: { card: 'summary_large_image', images: [SHARE_IMAGE.url] },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function Root({ children }: { children: React.ReactNode }) {
  return (<html lang="en-NZ" className={GeistSans.variable}><body><div id="app" className="enter">{children}</div><AppEnter /><Press /><Fades /><DrawerKeys /><ToastHost /></body></html>);
}
