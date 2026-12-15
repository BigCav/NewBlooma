// Marketing copy shared by the client views (Marketing.tsx) and the server pages that print structured data from it.
// Keep every claim to what the app does and the owner's stated pricing.
export type QA = { q: string; a: string };

export const CARD_FEES = 'Card payments are 2.09% + 20c per transaction, or 2.59% + 20c for payWave (tap) payments.';

export const LANDING_FAQ: QA[] = [
  { q: 'How much does it cost?', a: 'One stylist pays $24 + GST a month. With two or more stylists, each stylist is $19 + GST a month. Every feature is included at both prices. ' + CARD_FEES },
  { q: 'Do I need a card to start?', a: 'No. Create your account, set up your salon and try it before you pay.' },
  { q: 'Can I bring my clients from another system?', a: 'Yes. Export a CSV from your current system and import your clients, services and upcoming appointments in a few minutes.' },
  { q: 'Will my clients be able to book online?', a: 'Yes. You get a booking page to share on Instagram, Google and your front desk. Clients choose a service, a stylist and a time, and can change or cancel from their confirmation email.' },
  { q: 'How do payments work?', a: 'Take card payments at checkout, add tips and products, and see every sale in one place. ' + CARD_FEES },
  { q: 'Can I cancel any time?', a: 'Yes. There is no contract, and you can export your clients whenever you like.' },
];

export const PRICING_FAQ: QA[] = [
  { q: 'How is my price worked out?', a: 'One stylist pays $24 + GST a month. With two or more stylists, each stylist is $19 + GST a month, so a team of three is $57 + GST a month.' },
  { q: 'What do card payments cost?', a: CARD_FEES + ' The fee is the same in store and online.' },
  { q: 'What do I get for that?', a: 'Every feature is included: calendar, online booking, reminders, waitlist, gift cards, memberships and packages, sales, reports and payroll.' },
  { q: 'What counts as a stylist?', a: 'Anyone who takes bookings and has their own column in the calendar. Front desk staff who do not take bookings are not counted.' },
  { q: 'Can I add or remove stylists later?', a: 'Yes. Your price follows the number of stylists you have each month.' },
  { q: 'Can I bring my clients from another system?', a: 'Yes. Export a CSV from your current system and import your clients, services and upcoming appointments in a few minutes.' },
];

export const HAMILTON_FAQ: QA[] = [
  { q: 'Is there booking software for salons, spas and barbers in Hamilton?', a: 'Yes. Blooma gives Hamilton and Waikato salons, spas and barbers a team calendar, an online booking page, email reminders, a waitlist and checkout in one app.' },
  { q: 'How much does it cost?', a: 'One stylist pays $24 + GST a month. With two or more stylists, each stylist is $19 + GST a month. Every feature is included. ' + CARD_FEES },
  { q: 'Can my clients book online?', a: 'Yes. You get a booking page to share on Instagram, Google and your front desk. Clients choose a service, a stylist and a time, and can change or cancel from their confirmation email.' },
  { q: 'Can I move from Fresha, Timely or another system?', a: 'Yes. Export a CSV from your current system and import your clients, services and upcoming appointments in a few minutes.' },
  { q: 'Is there a contract?', a: 'No. There is no contract, and you can export your clients whenever you like.' },
];

export function faqJsonLd(items: QA[]) {
  return { '@type': 'FAQPage', mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
}
