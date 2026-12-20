// TEMPORARY, test links only: the booking confirmation email with sample details, to check its look. ?dark imitates a phone's dark mode.
import { mailButton, mailDetails, mailLinks, mailP, mailShell } from '@/lib/email-layout';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = new URL(req.url);
  if (!u.hostname.endsWith('.vercel.app')) return new Response('Not found', { status: 404 });
  const body = mailP('Hi John, your appointment is confirmed. Here are the details.')
    + mailDetails([['Service', 'Beard Trim and Shape, Head Massage'], ['With', 'Jordan Reid'], ['Date', 'Mon 21 Dec'], ['Time', '9:45am'], ['Booking', 'B-1002']])
    + mailButton('View or change your appointment', 'https://blooma.co.nz/b/blooma-demo')
    + mailLinks('Add to calendar', [{ label: 'Apple or Outlook', url: 'https://blooma.co.nz/b/blooma-demo' }, { label: 'Google', url: 'https://blooma.co.nz/b/blooma-demo' }]);
  let html = mailShell({ brand: 'Demo Salon', heading: 'You are booked in', body, footer: 'Demo Salon · B-1002', preheader: 'Hi John, your appointment is confirmed.' });
  if (u.searchParams.has('dark')) html = html.replace('</head>', '<style>html{filter:invert(1) hue-rotate(180deg);background:#fff}</style></head>');
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
