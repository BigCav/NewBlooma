import { SITE_URL } from '@/lib/site';
import { CARD_FEES, LANDING_FAQ } from '@/lib/marketing-content';
import { GUIDES, LANDINGS } from '@/lib/seo-pages';

// A plain-text summary for AI assistants and AI search (the llms.txt convention).
export function GET() {
  const body = `# Blooma

> Booking software for salons, spas and barbers in New Zealand. One simple app for the team calendar, online booking, email reminders, a waitlist and checkout.

## Pricing (NZD)
- Solo: $24 + GST a month for one stylist. Every feature included.
- Team of 2 or more: $19 + GST per stylist a month. Every feature included.
- ${CARD_FEES} The fee is the same in store and online.
- No contract. No card needed to start.

## Features
- One calendar for the whole team
- Online booking page clients can use any time, and change or cancel from their confirmation email
- Automatic email reminders and a waitlist for cancelled times
- Gift cards, packages and memberships
- Checkout, tips, products and sales
- Reports and payroll, including commission
- CSV import of clients, services and upcoming appointments from another system

## Questions
${LANDING_FAQ.map((f) => `- ${f.q} ${f.a}`).join('\n')}

## Pages
- [Home](${SITE_URL}/): what Blooma does
- [Pricing](${SITE_URL}/pricing): plans, card fees and a price calculator
- [Hamilton](${SITE_URL}/salon-software-hamilton): booking software for Hamilton and Waikato salons, spas and barbers
${LANDINGS.map((l) => `- [${l.crumb}](${SITE_URL}${l.path}): ${l.description}`).join('\n')}
- [Guides](${SITE_URL}/guides): advice for salons, spas and barbers
${GUIDES.map((g) => `- [${g.title}](${SITE_URL}/guides/${g.slug}): ${g.description}`).join('\n')}
- [Get started](${SITE_URL}/sign-up): create an account
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
