import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));


// Addresses from the old blooma.co.nz static site, sent to their nearest page in this app.
const OLD_MARKETING = [
  ['/for-business', '/'], ['/salon-software-auckland', '/'], ['/alternative-to-fresha', '/'], ['/alternative-to-timely', '/'],
  ['/explore', '/'], ['/privacy-policy', '/privacy'], ['/terms-conditions', '/terms'], ['/support', '/'], ['/refer-earn', '/'],
  ['/login', '/sign-in'], ['/customer-login-register-supabase', '/sign-in'], ['/business-auth', '/sign-up'], ['/salon-onboarding-supabase', '/sign-up'], ['/signup', '/sign-up'],
];
const OLD_APP = ['admin', 'platform-admin', 'salon-admin-v3-24-supabase', 'bookings', 'booking', 'new-booking', 'messages', 'team-chat', 'loyalty', 'addons', 'checkin', 'checkout', 'customer-checkout', 'payments', 'activity', 'client', 'profile', 'team-member'];
const oldRedirects = [
  ...OLD_MARKETING.flatMap(([from, to]) => [{ source: from, destination: to, permanent: true }, { source: from + '.html', destination: to, permanent: true }]),
  ...OLD_APP.flatMap((p) => [{ source: '/' + p, destination: '/calendar', permanent: false }, { source: '/' + p + '.html', destination: '/calendar', permanent: false }]),
  { source: '/venue/admin', destination: '/calendar', permanent: false },
  { source: '/venue/admin/:rest*', destination: '/:rest*', permanent: false },
  { source: '/salon-software-hamilton.html', destination: '/salon-software-hamilton', permanent: true },
  { source: '/index.html', destination: '/', permanent: true },
  // The new home and pricing pages were tried at these addresses before they replaced / and /pricing.
  { source: '/home', destination: '/', permanent: true },
  { source: '/pricing1', destination: '/pricing', permanent: true },
  { source: '/:page(calendar|clients|services|team|reports|settings|gift-cards).html', destination: '/:page', permanent: true },
];

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  poweredByHeader: false,
  // Keep visited pages for a short while so tapping back to one is instant. Saving anything refreshes them.
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  webpack(config) {
    config.resolve.alias = { ...config.resolve.alias, '@': path.join(root, 'src') };
    return config;
  },
  async redirects() { return oldRedirects; },
  async headers() {
    return [{ source: '/(.*)', headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Content-Security-Policy', value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'" },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
    ] }, { source: '/demo/:path*', headers: [
      // Preview pages for salons that haven't signed up: never indexed, cached or archived.
      { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
      { key: 'Cache-Control', value: 'private, no-store' },
    ] }];
  },
};
