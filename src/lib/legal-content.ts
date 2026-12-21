// Privacy and terms copy for blooma.co.nz.
export type Part = string | { gap: string } | { list: (string | { gap: string })[] };
export type Section = { h: string; parts: Part[] };

export const LEGAL_UPDATED = '15 December 2026';
/** The privacy policy's own date (it changed after the terms). */
export const PRIVACY_UPDATED = '21 December 2026';

export const PRIVACY: Section[] = [
  { h: 'Who we are', parts: [
    'Blooma is booking software for salons, spas and barbers in New Zealand. In this policy, “Blooma”, “we” and “us” mean Blooma.',
    'You can contact us about privacy at hello@blooma.co.nz.',
  ] },
  { h: 'Two kinds of information', parts: [
    'Blooma holds information about the salons that use it, and information about those salons’ clients. We treat them differently.',
    { list: [
      'Salon owners and staff: we collect this information ourselves, and we are responsible for it.',
      'Salon clients: each salon collects this information to run its business, and the salon is responsible for it under the Privacy Act 2020. We hold it for the salon and use it only to provide Blooma to that salon. If you are a client, please ask your salon first about your information. We will help the salon answer you.',
    ] },
  ] },
  { h: 'What we collect about salon owners and staff', parts: [
    { list: [
      'Your name, email address and phone number.',
      'Your password, stored only in scrambled (hashed) form by our sign-in provider.',
      'Your salon’s details, such as its name, address, opening hours, services, prices, products and photos.',
      'Rosters, shifts, timesheets, hours worked, commission rates and pay amounts.',
      'A record of changes made in the app, so you can see who did what.',
    ] },
  ] },
  { h: 'What salons keep about their clients', parts: [
    { list: [
      'Name, email address and phone number.',
      'Bookings, services, sales, receipts, gift cards and packages.',
      'Notes the salon adds, such as a colour formula.',
      'Birthday (day and month only), if the salon records it.',
      'Whether the client has agreed to marketing messages.',
      'Answers to consultation and intake forms. These can include health information the form asks for, such as allergies or patch test results, along with the client’s typed name and photo consent.',
      'Reviews the client leaves after a visit.',
      'If the client creates an account to manage bookings, their email address and a scrambled (hashed) password.',
    ] },
  ] },
  { h: 'Card payments', parts: [
    'Card details are entered on Windcave’s secure payment page or on the salon’s Windcave terminal. Blooma never sees or stores full card numbers. We keep the transaction reference, amount, tip, any surcharge, the approval code and whether the payment went through.',
  ] },
  { h: 'Cookies and technical information', parts: [
    'We use cookies only to keep you signed in. We do not use advertising or tracking cookies. To protect accounts, we count repeated sign-in attempts and lock an account for a short time after too many failed tries. Our hosting provider keeps standard server logs, which include IP addresses.',
  ] },
  { h: 'How we use information', parts: [
    { list: [
      'To run Blooma: bookings, the calendar, checkout, receipts and reports.',
      'To send account emails, such as a welcome email or a password reset.',
      'To send the messages each salon turns on, such as booking confirmations, reminders, review requests and waitlist offers. Birthday and come-back messages only go to clients who agreed to marketing, and every marketing message has an unsubscribe link.',
      'To give support, keep Blooma secure and prevent misuse.',
      'To bill salons and meet our legal obligations.',
    ] },
    'We do not sell personal information, and we do not use salon clients’ information to market Blooma.',
  ] },
  { h: 'Who we share it with', parts: [
    'We use these service providers to run Blooma. They handle information only on our instructions:',
    { list: [
      'Supabase: database and sign-in. Data is stored in Sydney, Australia.',
      'Vercel: website hosting. The app runs on servers in Sydney, Australia.',
      'Resend: sending emails. Emails may be processed in the United States.',
      'Windcave: card payments, for salons that turn them on.',
      'Twilio: text messages, only if text messages are turned on for a salon. Messages may be processed in the United States.',
    ] },
    'We will also share information if the law requires it.',
  ] },
  { h: 'Keeping it safe', parts: [
    'Connections to Blooma are encrypted. Each salon can only see its own data. Payment account keys are stored encrypted, and passwords are stored as hashes.',
    'If a privacy breach is likely to cause serious harm, we will tell the people affected and the Office of the Privacy Commissioner, as the Privacy Act 2020 requires.',
  ] },
  { h: 'How long we keep it', parts: [
    'We keep a salon’s information while its account is open. When a salon closes its account, it can export its clients first. We delete the salon’s information 28 days after the account closes.',
  ] },
  { h: 'Seeing and correcting your information', parts: [
    'You can ask to see the personal information we hold about you and ask us to correct it. We will reply within 20 working days. If you are a salon client, ask your salon first.',
    'If you are not happy with how we handle your information, you can complain to the Office of the Privacy Commissioner at privacy.org.nz.',
  ] },
  { h: 'Changes to this policy', parts: [
    'We will post any changes on this page and update the date at the top. If a change matters to how we use your information, we will email salon owners first.',
  ] },
];

export const TERMS: Section[] = [
  { h: 'About these terms', parts: [
    'These terms are an agreement between your business and Blooma (“we” or “us”).',
    'By creating an account, you agree to these terms for your business. You must be 18 or over to create an account.',
  ] },
  { h: 'Your account', parts: [
    { list: [
      'Give accurate details and keep them up to date.',
      'Keep your password private. You are responsible for what happens in your account, including what staff you invite do.',
      'Tell us straight away if you think someone has got into your account.',
    ] },
  ] },
  { h: 'Price', parts: [
    { list: [
      'Solo: $24 + GST a month for one stylist.',
      'Team of 2 or more: $19 + GST per stylist a month.',
      'Every feature is included at both prices. You do not need a card to start.',
    ] },
    'Prices do not include GST. GST is added at the current rate.',
    'We invoice the monthly fee by email in advance, on the same day each month as the day you signed up. Each invoice is due within 7 days.',
    'If we change the price, we will email you at least 30 days before the new price applies.',
  ] },
  { h: 'Card payments', parts: [
    'To take card payments in Blooma, you need your own Windcave merchant account, and Windcave’s own terms apply to it. Payments go through Windcave to your merchant account. Blooma does not hold your money.',
    'Card payments are 2.09% + 20c per transaction, or 2.59% + 20c for payWave (tap) payments.',
    'The card fee is charged per transaction. We add up each month’s card fees and include them on your next monthly invoice.',
    'Refunds and disputes about a payment are between you, your client and Windcave.',
  ] },
  { h: 'Your clients’ information', parts: [
    'You are responsible for the information you keep about your clients in Blooma, under the Privacy Act 2020. You agree to:',
    { list: [
      'Collect only what you need, and tell clients that you use Blooma to manage bookings. You can link to our privacy policy.',
      'Get any consent you need, including for consultation forms that ask about health.',
      'Only send marketing messages to clients who agreed to receive them, as the Unsolicited Electronic Messages Act 2007 requires.',
    ] },
    'We will handle your clients’ information only to provide Blooma to you, as our privacy policy describes.',
  ] },
  { h: 'Fair use', parts: [
    'You must not use Blooma to break the law, send spam, harass anyone, try to get around its security, copy or resell it, or overload it.',
  ] },
  { h: 'Your data', parts: [
    'Your salon’s information belongs to you. You can export your clients at any time.',
  ] },
  { h: 'Keeping Blooma running', parts: [
    'We work to keep Blooma available and to fix problems quickly, but we cannot promise it will never be interrupted. Where we can, we will plan maintenance for quiet times.',
  ] },
  { h: 'Cancelling', parts: [
    'There is no contract. You can cancel at any time, and your plan runs until the end of the period you have paid for.',
    'We do not refund part months. If you cancel partway through a month, you keep using Blooma until the end of that month.',
    'We may suspend or close an account that is not paid or that breaks these terms. Where it is reasonable, we will tell you first and give you time to fix it.',
  ] },
  { h: 'Liability', parts: [
    'You are using Blooma for your business, so the Consumer Guarantees Act 1993 does not apply, and you agree that it is fair and reasonable for the Fair Trading Act 1986 sections 9, 12A and 13 not to apply either.',
    'As far as the law allows, we are not liable for any indirect loss, such as lost profits or lost bookings. Our total liability to you is limited to the fees you paid us in the 12 months before the claim.',
  ] },
  { h: 'Changes to these terms', parts: [
    'We will email you at least 30 days before any change that affects you. If you keep using Blooma after that, the new terms apply.',
  ] },
  { h: 'New Zealand law', parts: [
    'These terms are governed by New Zealand law, and New Zealand courts can hear any dispute.',
  ] },
  { h: 'Contact', parts: ['Email us at hello@blooma.co.nz.'] },
];
