// Search landing pages (one per kind of business) and guides. Each page has its own wording so none is a copy of another.
// Keep every claim to what the app does and the owner's stated pricing: no reviews, customer counts, made-up figures or claims about other products.
import type { Part } from '@/lib/legal-content';
import { CARD_FEES, type QA } from '@/lib/marketing-content';

export type Card = { t: string; d: string };
export type Landing = {
  path: string; crumb: string; title: string; description: string; h1: string; intro: string;
  cardsTitle: string; cards: Card[]; how: { h: string; p: string }; faqTitle: string; faq: QA[]; priceTitle: string; guides: string[];
};
export type Guide = {
  slug: string; title: string; description: string; h1: string; intro: string; published: string; updated: string; minutes: number;
  sections: { h: string; parts: Part[] }[]; faq: QA[]; links: [string, string][];
};

const PRICE = 'One person pays $24 + GST a month. With two or more, each person taking bookings is $19 + GST a month. Every feature is included. ';
const MOVE = 'Yes. Export a CSV from your current system and import your clients, services and upcoming appointments in a few minutes.';

export const LANDINGS: Landing[] = [
  {
    path: '/hair-salon-booking-software', crumb: 'Hair salons',
    title: 'Hair Salon Booking Software NZ',
    description: 'Booking software for New Zealand hair salons: online booking, a stylist calendar with processing time, patch tests, consultation forms, reminders and checkout. From $19 + GST per stylist.',
    h1: 'Booking software for hair salons.',
    intro: 'A calendar that understands colour, an online booking page clients can use at any hour, and checkout with products and tips. Made for New Zealand hair salons, from one chair to a full floor.',
    cardsTitle: 'Made for how a hair salon runs.',
    cards: [
      { t: 'Processing time', d: 'Give a colour service its processing time, and the stylist can be booked for another client while it develops.' },
      { t: 'Patch tests on file', d: 'Record a patch test with its date and result on the client, so it is there before the next colour.' },
      { t: 'Consultation forms', d: 'Clients fill in your form before their appointment, and the answers sit on their profile.' },
      { t: 'Repeat appointments', d: 'Book a regular cut or regrowth colour every few weeks in one go.' },
      { t: 'A column per stylist', d: 'Each stylist has their own column and hours, with online booking only showing times they are free.' },
      { t: 'Products and commission', d: 'Sell retail at checkout, add tips, and work out each stylist\u2019s pay and commission in payroll.' },
    ],
    how: { h: 'Fewer gaps in the book.', p: 'Clients get a confirmation and a reminder email, and can move or cancel from the link inside it. When someone cancels, the time is offered to clients on your waitlist, so a free slot has a better chance of being filled.' },
    faqTitle: 'Questions from hair salons.',
    faq: [
      { q: 'Can I book another client while a colour is processing?', a: 'Yes. Set a processing time on the service and that part of the appointment stays open, so the stylist can take another client while the colour develops.' },
      { q: 'Can clients choose their stylist online?', a: 'Yes. Clients pick services, then a stylist and a time. Only the stylists who do those services, and only the times they are free, are shown.' },
      { q: 'How much does it cost?', a: PRICE + CARD_FEES },
      { q: 'Can I bring my clients from another system?', a: MOVE },
    ],
    priceTitle: 'Pricing for hair salons',
    guides: ['how-to-reduce-no-shows-salon', 'switch-salon-booking-software'],
  },
  {
    path: '/barber-booking-software', crumb: 'Barbers',
    title: 'Barber Booking Software NZ',
    description: 'Booking app for New Zealand barbers: online booking for regulars, a calendar per barber, walk-in sales at checkout, tips and reminders. $24 + GST solo, $19 + GST per barber.',
    h1: 'Booking software for barbers.',
    intro: 'Let regulars book their next cut online, keep every barber\u2019s day in one calendar, and put walk-ins straight through checkout. Simple enough to run from your phone between cuts.',
    cardsTitle: 'Made for a busy shop.',
    cards: [
      { t: 'Online booking for regulars', d: 'Clients pick a cut, a barber and a time from your booking page, at any hour.' },
      { t: 'Walk-ins at checkout', d: 'A sale does not need a client profile, so a quick walk-in cut goes straight through checkout.' },
      { t: 'A calendar per barber', d: 'Each barber has their own column and hours, on a phone or the shop computer.' },
      { t: 'Repeat bookings', d: 'Book a regular\u2019s cut every two or three weeks in one go.' },
      { t: 'Tips and products', d: 'Add a tip and a pot of wax to the sale, and see every sale in one place.' },
      { t: 'Bring regulars back', d: 'Send a \u201cwe miss you\u201d email to clients who have not been in for a while and agreed to hear from you.' },
    ],
    how: { h: 'Built for short appointments.', p: 'Barbering runs on twenty and thirty minute slots. Blooma shows the whole day at a glance, reminds clients by email so fewer chairs sit empty, and offers a cancelled time to the waitlist.' },
    faqTitle: 'Questions from barbers.',
    faq: [
      { q: 'Can I still take walk-ins?', a: 'Yes. Book them into a free gap in the calendar, or put the sale straight through checkout without making a client profile.' },
      { q: 'How much does it cost for a barber shop?', a: 'A solo barber pays $24 + GST a month. With two or more barbers, each barber is $19 + GST a month, so a shop of four is $76 + GST a month. ' + CARD_FEES },
      { q: 'Can clients book online from Instagram?', a: 'Yes. You get a booking page link to put in your Instagram bio, on Google and on your front window.' },
      { q: 'Is there a contract?', a: 'No. There is no contract, and you can export your clients whenever you like.' },
    ],
    priceTitle: 'Pricing for barbers',
    guides: ['online-booking-for-salons', 'how-to-reduce-no-shows-salon'],
  },
  {
    path: '/spa-booking-software', crumb: 'Spas',
    title: 'Spa Booking Software NZ',
    description: 'Booking software for New Zealand day spas and massage clinics: online booking, gift cards, treatment packages, intake forms, reminders and checkout. From $19 + GST per therapist.',
    h1: 'Booking software for day spas.',
    intro: 'Sell gift cards and treatment packages, send intake forms before the first visit, and keep every therapist\u2019s day in one calendar. Made for New Zealand day spas, massage and wellness clinics.',
    cardsTitle: 'Made for treatments, not just bookings.',
    cards: [
      { t: 'Gift cards', d: 'Sell gift cards and track every balance as it is spent.' },
      { t: 'Treatment packages', d: 'Sell a prepaid bundle, like five massages, and see how many are left.' },
      { t: 'A column per therapist', d: 'Each therapist has their own hours and treatments, so online booking only offers times they are free.' },
      { t: 'Intake forms', d: 'Clients fill in your form before their appointment, so you are not doing paperwork at the door.' },
      { t: 'Waitlist for cancelled times', d: 'When a client cancels, the time is offered to clients on your waitlist.' },
      { t: 'Reviews and reminders', d: 'Clients get reminder emails before, and a review request after, when you turn them on.' },
    ],
    how: { h: 'Calm at the front desk.', p: 'Clients book online, fill in their form at home and get a reminder before they arrive. Your team sees the day in one calendar, and checkout takes card payments, tips and gift card balances in one place.' },
    faqTitle: 'Questions from spas.',
    faq: [
      { q: 'Can I sell gift cards and packages?', a: 'Yes. Gift cards and prepaid packages are included in every plan, and each balance is tracked as it is used.' },
      { q: 'Can clients fill in a health or intake form before they arrive?', a: 'Yes. Build your form in Blooma and clients fill it in before their appointment. The answers are kept on their profile.' },
      { q: 'How much does it cost?', a: PRICE + CARD_FEES },
      { q: 'Can I bring my clients from another system?', a: MOVE },
    ],
    priceTitle: 'Pricing for spas',
    guides: ['salon-gift-cards-and-packages', 'online-booking-for-salons'],
  },
  {
    path: '/beauty-salon-booking-software', crumb: 'Beauty and nails',
    title: 'Beauty and Nail Salon Booking Software NZ',
    description: 'Booking software for New Zealand beauty, nail, lash and brow salons: online booking, patch tests, client forms, repeat infills, packages and birthday emails. From $19 + GST per therapist.',
    h1: 'Booking software for beauty and nail salons.',
    intro: 'For nail techs, lash and brow artists and beauty therapists in New Zealand. Clients book online, you keep patch tests and forms on file, and regular infills book themselves into the calendar.',
    cardsTitle: 'Made for beauty and nails.',
    cards: [
      { t: 'Patch tests on file', d: 'Record a patch test for a lash or brow tint with its date and result, right on the client.' },
      { t: 'Client forms', d: 'Send your consultation form before the first appointment and keep the answers.' },
      { t: 'Repeat infills', d: 'Book a client\u2019s infill or refill every two or three weeks in one go.' },
      { t: 'Add-ons as extras', d: 'Clients add extras, like nail art or a tint, as their own step when they book online.' },
      { t: 'Packages', d: 'Sell a bundle of treatments up front and see what is left on each client.' },
      { t: 'Birthday emails', d: 'Send a happy birthday email to clients who agreed to hear from you.' },
    ],
    how: { h: 'Your book, filled while you work.', p: 'You are busy with a client, not the phone. Your booking page takes bookings any time, reminders go out by email, and a cancelled time is offered to your waitlist.' },
    faqTitle: 'Questions from beauty and nail salons.',
    faq: [
      { q: 'I work alone. Is it worth it?', a: 'Blooma is $24 + GST a month for one person, with every feature included. ' + CARD_FEES },
      { q: 'Can clients add extras when they book?', a: 'Yes. After choosing their services, clients see your extras as their own step and can add the ones they want.' },
      { q: 'Can I keep patch test records?', a: 'Yes. A patch test is recorded on the client with a date and a result.' },
      { q: 'Can I bring my clients from another system?', a: MOVE },
    ],
    priceTitle: 'Pricing for beauty salons',
    guides: ['how-to-reduce-no-shows-salon', 'salon-gift-cards-and-packages'],
  },
];

export const GUIDES: Guide[] = [
  {
    slug: 'how-to-reduce-no-shows-salon',
    title: 'How to Reduce No-Shows at Your Salon',
    description: 'Practical ways for salons, spas and barbers to cut no-shows and late cancellations: reminders, easy rescheduling, a waitlist, a clear policy and rebooking at checkout.',
    h1: 'How to reduce no-shows at your salon.',
    intro: 'A missed appointment is time you cannot sell twice. Most no-shows are not people being rude. They forgot, or it felt too awkward to cancel. Here is what helps, in the order we would set it up.',
    published: '2026-12-21', updated: '2026-12-21', minutes: 5,
    sections: [
      { h: '1. Send a confirmation straight away', parts: ['A confirmation email the moment someone books tells them the time is real and gives them everything in one place: the date, the time, who they are seeing and what they booked.', 'Clients who booked by phone or message should get one too, so every booking has the same paper trail.'] },
      { h: '2. Remind them before the day', parts: ['An automatic reminder catches the people who simply forgot. It is the single biggest fix for most salons, and it costs you nothing once it is set up.', 'Keep it short: the time, the address, and a link to change the booking.'] },
      { h: '3. Make cancelling easy', parts: ['This sounds backwards, but a client who can move or cancel in two taps will do that instead of not turning up. A no-show leaves you a gap with no warning. A cancellation the day before gives you a chance to fill it.', 'In Blooma, the confirmation and reminder emails have a link where clients can change or cancel their own booking.'] },
      { h: '4. Fill the gap from a waitlist', parts: ['Keep a list of clients who want an earlier time. When someone cancels, offer the time to them first.', 'Blooma offers a cancelled time to clients on your waitlist automatically, so you are not texting around during a busy day.'] },
      { h: '5. Write down your policy', parts: ['Decide how much notice you need to change or cancel, and what happens when someone does not show. Put it on your booking page and in your confirmation emails, so nobody is surprised.', { list: ['Say how much notice you need, in hours.', 'Say what happens after a no-show, and keep to it.', 'Be kind about real emergencies. Regulars remember.'] }, 'In Blooma, you choose how late clients can cancel for free (2, 24 or 48 hours before) and the shortest notice you take for a new booking.'] },
      { h: '6. Rebook before they leave', parts: ['The easiest booking to keep is one made at the counter. Offer the next appointment at checkout, and use repeat appointments for clients who come on a regular cycle.'] },
      { h: '7. Keep track', parts: ['Mark no-shows when they happen. A record on the client shows who is a one-off and who is a pattern, so you can have the right conversation with the right person.'] },
    ],
    faq: [
      { q: 'What is the best way to stop salon no-shows?', a: 'Send a confirmation when the booking is made, a reminder before the day, and make it easy to change or cancel. Then offer cancelled times to a waitlist so gaps get filled.' },
      { q: 'Should I make it harder to cancel?', a: 'No. An easy cancel the day before gives you time to fill the slot. A hard one tends to turn into a no-show.' },
    ],
    links: [['/hair-salon-booking-software', 'Booking software for hair salons'], ['/beauty-salon-booking-software', 'Booking software for beauty and nail salons']],
  },
  {
    slug: 'online-booking-for-salons',
    title: 'How to Set Up Online Booking for Your Salon',
    description: 'A step by step guide to taking online bookings at a New Zealand salon, spa or barber: what to put on your booking page and where to share the link.',
    h1: 'How to set up online booking for your salon.',
    intro: 'Clients often want to book at 10pm, not during your busiest hour. An online booking page takes those bookings for you. Here is how to set one up well, and where to put the link so people find it.',
    published: '2026-12-21', updated: '2026-12-21', minutes: 4,
    sections: [
      { h: '1. Tidy your service menu', parts: ['Clients book what they can understand. Use plain names, a one-line description, a length and a price for each service.', { list: ['Group services into a few categories, like Cuts, Colour and Treatments.', 'Put add-ons, like a toner or nail art, as extras rather than separate services.', 'Leave off services that need a chat first, and ask clients to get in touch for those.'] }] },
      { h: '2. Set your team and hours', parts: ['Add each person who takes bookings, their working hours and which services they do. Online booking should only ever show times that are really free.', 'If a service has processing time or needs a gap after it, set that on the service so the calendar books around it.'] },
      { h: '3. Set your booking rules', parts: ['Decide how far ahead clients can book, the shortest notice you will take, and how late they can cancel for free. Clear rules up front save awkward messages later.', 'Add your address and a short line about the salon, so a new client knows what to expect.'] },
      { h: '4. Share the link everywhere clients look', parts: [{ list: ['Your Instagram and Facebook bio.', 'Your Google Business Profile, as the booking link.', 'Your website, on a clear Book now button.', 'Your email signature and your replies to messages.'] }] },
      { h: '5. Tell your regulars', parts: ['Let existing clients know they can now book online. A short message to your regulars, or a note at the counter, gets the first bookings coming in.'] },
      { h: 'How it works in Blooma', parts: ['Every Blooma salon gets its own booking page. Clients choose services, any extras, a team member and a time, then get a confirmation email with a link to change or cancel. You can try it on the demo salon before you sign up.'] },
    ],
    faq: [
      { q: 'Do clients need an account to book online?', a: 'In Blooma, clients enter their details when they book. One client account works across every Blooma salon, so returning clients do not have to type everything again.' },
      { q: 'Where should I put my booking link?', a: 'In your Instagram and Facebook bio, as the booking link on your Google Business Profile, on your website and in your message replies.' },
    ],
    links: [['/barber-booking-software', 'Booking software for barbers'], ['/spa-booking-software', 'Booking software for day spas']],
  },
  {
    slug: 'switch-salon-booking-software',
    title: 'How to Switch Salon Booking Software Without Losing Clients',
    description: 'How to move a salon, spa or barber to new booking software: what to export, when to switch, how to bring upcoming appointments across, and what to tell clients.',
    h1: 'How to switch salon booking software without losing clients.',
    intro: 'Changing systems feels risky because your whole book lives in it. Done in the right order, it takes an afternoon. Here is the order we suggest.',
    published: '2026-12-21', updated: '2026-12-21', minutes: 4,
    sections: [
      { h: '1. Pick a quiet week', parts: ['Switch at the start of a quieter week, not before a public holiday or a busy season. You want a few calm days to get used to the new calendar.'] },
      { h: '2. Export from your old system', parts: ['Most booking systems let you download your data as a CSV file, which opens in a spreadsheet. Export these three:', { list: ['Clients, with names, phone numbers and emails.', 'Services, with lengths and prices.', 'Upcoming appointments.'] }, 'Keep a copy of every file somewhere safe before you change anything.'] },
      { h: '3. Set up the basics first', parts: ['In the new system, add your salon details, opening hours and team. Then import your files. In Blooma, you can import clients, services and upcoming appointments from a CSV.'] },
      { h: '4. Check before you go live', parts: [{ list: ['Look through the next two weeks of appointments and compare them with the old system.', 'Check a few clients have the right contact details.', 'Make a test booking on your new booking page.'] }] },
      { h: '5. Move your links on the same day', parts: ['Change the booking link in your Instagram bio, on Google and on your website at the same time, so new bookings only go to one place.'] },
      { h: '6. Tell your clients', parts: ['A short note is enough: you have a new booking page, here is the link, and existing appointments have not changed.'] },
      { h: '7. Close the old account last', parts: ['Keep the old system open until the bookings made there have passed and you have your final export. Then cancel it.'] },
    ],
    faq: [
      { q: 'Will I lose my client list if I change booking software?', a: 'Not if you export it first. Download your clients, services and upcoming appointments as CSV files, then import them into the new system.' },
      { q: 'How long does it take to switch?', a: 'For most small salons, an afternoon to set up and import, then a few days of checking.' },
    ],
    links: [['/pricing', 'Blooma pricing'], ['/hair-salon-booking-software', 'Booking software for hair salons']],
  },
  {
    slug: 'salon-gift-cards-and-packages',
    title: 'Gift Cards and Packages for Salons: A Simple Guide',
    description: 'How salon, spa and barber gift cards and prepaid packages work, when each makes sense, and how to run them without a spreadsheet.',
    h1: 'Gift cards and packages for salons.',
    intro: 'Both bring money in before the appointment, and both bring clients back. They work in different ways, so it helps to know which one fits what you want.',
    published: '2026-12-21', updated: '2026-12-21', minutes: 4,
    sections: [
      { h: 'Gift cards: new clients through old ones', parts: ['A gift card is a set amount someone buys for someone else. It is often how a new client walks in for the first time.', { list: ['Sell them all year, and remind clients before Christmas, Mother\u2019s Day and Valentine\u2019s Day.', 'Track each balance so a card can be spent over more than one visit.', 'Make sure the whole team can check a balance at checkout.'] }] },
      { h: 'Packages: regulars who come back on time', parts: ['A package is a bundle of the same treatment bought up front, like five massages or six blow waves. The client gets a reason to keep coming, and your book fills in advance.', 'Keep packages to treatments people already book on a cycle, and set how long a package is valid for so it does not sit open for years.'] },
      { h: 'Which one should you start with?', parts: [{ list: ['Want new clients? Start with gift cards.', 'Want regulars to come back on a steady cycle? Try packages.', 'Not sure? Gift cards are the easier first step, because clients already know how they work.'] }] },
      { h: 'Pricing them', parts: ['A small saving on a package, like one visit in six at a lower price, is usually enough. Gift cards normally sell at face value. Whatever you choose, write the terms down so clients and staff understand them the same way.'] },
      { h: 'Running them in Blooma', parts: ['Gift cards and packages are included in every Blooma plan. You set the number of visits, the price and how long a package is valid for, and every balance is tracked as it is used. Sales show up with everything else in one place.'] },
    ],
    faq: [
      { q: 'What is a salon package?', a: 'A set number of the same treatment, paid for up front, that the client uses over several visits.' },
      { q: 'Does Blooma cost extra for gift cards and packages?', a: 'No. They are included at $24 + GST a month solo, or $19 + GST per stylist for teams.' },
    ],
    links: [['/spa-booking-software', 'Booking software for day spas'], ['/beauty-salon-booking-software', 'Booking software for beauty and nail salons']],
  },
];

export const landing = (path: string) => LANDINGS.find((l) => l.path === path)!;
export const guide = (slug: string) => GUIDES.find((g) => g.slug === slug);
