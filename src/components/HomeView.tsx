'use client';
// The marketing pages (home, pricing, Hamilton, privacy and terms): built from the same pieces as the salon page, booking steps and admin, so the site
// and the app look like one thing. Grey page, white cards, black for what is picked, round pills, the sliding switch, and on a phone
// the page scrolls inside the screen above a white bottom bar, like the salon page.
import Link from 'next/link';
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { S } from '@/app/(dash)/calendar/pickers';
import { Tabs } from '@/components/Tabs';
import { Faq } from '@/components/Marketing';
import { CARD_FEES, HAMILTON_FAQ, LANDING_FAQ, PRICING_FAQ } from '@/lib/marketing-content';
import type { Part, Section } from '@/lib/legal-content';
import { GUIDES, LANDINGS, guide as findGuide, landing as findLanding } from '@/lib/seo-pages';

const REGISTER = '/sign-up';
const DEMO = '/b/blooma-demo';
const FONT = 'color:#0E1116;font-family:var(--font-geist-sans),system-ui,sans-serif;font-size:14px;line-height:1.4';
const CARD = (r: number, p: number, gap = 14) => `box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:${r}px;padding:${p}px;display:flex;flex-direction:column;gap:${gap}px`;
const BLACK = 'display:flex;align-items:center;justify-content:center;height:52px;padding:0 28px;box-sizing:border-box;border:0;border-radius:999px;background:#0E1116;color:#FFFFFF;font:inherit;font-size:15px;font-weight:500;text-decoration:none;cursor:pointer';
const OUTLINE = 'display:flex;align-items:center;justify-content:center;height:52px;padding:0 28px;box-sizing:border-box;border:1px solid #E6E8EC;border-radius:999px;background:#FFFFFF;color:#0E1116;font:inherit;font-size:15px;font-weight:500;text-decoration:none;cursor:pointer';
const PILL = (h: number) => `display:inline-flex;align-items:center;justify-content:center;height:${h}px;padding:0 ${h > 40 ? 22 : 16}px;box-sizing:border-box;border-radius:999px;font-size:14.5px;font-weight:500;text-decoration:none;white-space:nowrap`;
const SUB = 'margin:0;color:#5E6673;line-height:1.5';

// The app at work, drawn in its own style: what a client sees, what the salon sees, and checkout.
const SHOW = [['book', 'Booking'], ['day', 'Calendar'], ['pay', 'Checkout']] as const;
type Show = (typeof SHOW)[number][0];
const SHOW_TEXT: Record<Show, { t: string; d: string }> = {
  book: { t: 'A booking page clients enjoy', d: 'Clients pick services, a team member and a time, any time of day. Share the link on Instagram, Google and your front desk.' },
  day: { t: "The whole team's day in one view", d: 'Every appointment in one calendar. Reminders go out by email, and cancelled times are offered to your waitlist.' },
  pay: { t: 'Checkout in a few taps', d: 'Take card payments, add tips and products, and see every sale in one place.' },
};
const FEATURES = [
  { t: 'Online booking', d: 'Your own booking page, with the services and team you choose.' },
  { t: 'Team calendar', d: "Everyone's day in one view, on a phone or a computer." },
  { t: 'Reminders and waitlist', d: 'Automatic email reminders, and cancelled times offered to your waitlist.' },
  { t: 'Gift cards and packages', d: 'Sell gift cards and prepaid bundles, and track every balance.' },
  { t: 'Checkout and sales', d: 'Card payments, tips and products, with every sale in one place.' },
  { t: 'Reports and payroll', d: 'See what is working, and work out team pay without a spreadsheet.' },
];
const STEPS = [
  { t: 'Create your account', d: 'Add your salon name and opening hours.' },
  { t: 'Add services and team', d: 'Set prices, lengths and who does what.' },
  { t: 'Share your booking link', d: 'Put it on Instagram, Google and your front desk.' },
];

// The phone layout below 768px, like the rest of the app. The server guesses from the browser so the first paint is already right.
function useNarrow(guess: boolean | null) {
  const [narrow, setNarrow] = useState<boolean | null>(guess);
  useEffect(() => {
    const mq = window.matchMedia('(max-width:767px)');
    const f = () => setNarrow(mq.matches);
    f(); mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  return narrow;
}

const Tick = ({ c = '#FFFFFF' }: { c?: string }) => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
const Bars = ({ n, of }: { n: number; of: number }) => <div aria-hidden="true" style={S('display:flex;gap:6px')}>{Array.from({ length: of }, (_, i) => <span key={i} style={S('flex:1 1 0;height:4px;border-radius:999px;background:' + (i < n ? '#0E1116' : '#E6E8EC'))} />)}</div>;

function Svc({ name, sub, len, price, on }: { name: string; sub: string; len: string; price: string; on?: boolean }) {
  return (
    <div style={S('box-sizing:border-box;border-radius:18px;padding:14px 16px;display:flex;flex-direction:column;gap:6px;' + (on ? 'background:#0E1116;color:#FFFFFF;border:1px solid #0E1116' : 'background:#FFFFFF;border:1px solid #E6E8EC'))}>
      <div style={S('display:flex;justify-content:space-between;gap:12px')}><span style={S('font-size:15px;font-weight:500')}>{name}</span><span aria-hidden="true" style={S('flex:0 0 22px;width:22px;height:22px;border-radius:999px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;' + (on ? 'background:#FFFFFF' : 'border:1px solid #D5D9E0'))}>{on ? <Tick c="#0E1116" /> : null}</span></div>
      <span style={S('font-size:13px;color:' + (on ? '#C4C9D2' : '#5E6673'))}>{sub}</span>
      <div style={S('display:flex;justify-content:space-between;font-size:13px')}><span style={S('color:' + (on ? '#C4C9D2' : '#5E6673'))}>{len}</span><span style={S('font-weight:600;font-size:14.5px')}>{price}</span></div>
    </div>
  );
}

/** One picture of the app per switch option. All three sit in one grid cell, so the frame is as tall as the tallest, every picture keeps
 *  its full padding, and switching never moves the page below. Only the chosen one shows (and fades in). */
function Preview({ k, m, on }: { k: Show; m: boolean; on: boolean }) {
  const frame = 'grid-area:1/1;box-sizing:border-box;min-width:0;border-radius:24px;background:' + (m ? '#FFFFFF' : '#F4F5F7') + ';border:1px solid #E6E8EC;padding:' + (m ? 16 : 20) + 'px;display:flex;flex-direction:column;gap:10px' + (on ? '' : ';visibility:hidden');
  const cls = on ? 'fade-in' : undefined;
  if (k === 'book') return (
    <div className={cls} style={S(frame)} aria-hidden="true">
      <div style={S('display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#5E6673')}><span>Step 1 of 4</span><span style={S('display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:999px;background:#E7F6EF;color:#12805C;font-size:12px;font-weight:500')}><span style={S('width:6px;height:6px;border-radius:999px;background:currentColor')} />Open now</span></div>
      <Bars n={1} of={4} />
      <div style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em;margin:4px 0 2px')}>Choose your services</div>
      <Svc name="Blow Wave" sub="Wash and blow dry, styled to finish." len="45 min" price="$60" on />
      <Svc name="Men's Cut" sub="Cut and finish, with a neck shave." len="30 min" price="$45" />
    </div>
  );
  if (k === 'day') {
    const row = (time: string, who: string, what: string, staff: string, tone: string) => (
      <div key={time} style={S('display:flex;align-items:center;gap:12px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:18px;padding:10px 14px')}>
        <span style={S('flex:0 0 52px;font-size:13px;color:#5E6673')}>{time}</span>
        <span style={S('flex:0 0 4px;align-self:stretch;border-radius:999px;background:' + tone)} />
        <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:14.5px;font-weight:600')}>{who}</span><span style={S('display:block;font-size:13px;color:#5E6673')}>{what}</span></span>
        <span style={S('flex:0 0 auto;height:26px;padding:0 10px;border-radius:999px;background:#F4F5F7;font-size:12px;font-weight:500;display:flex;align-items:center')}>{staff}</span>
      </div>
    );
    return (
      <div className={cls} style={S(frame)} aria-hidden="true">
        <div style={S('display:flex;gap:6px')}>{['Mon 22', 'Tue 23', 'Wed 24', 'Thu 25'].map((d, i) => <span key={d} style={S('flex:1 1 0;height:36px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:500;' + (i === 1 ? 'background:#0E1116;color:#FFFFFF' : 'background:#FFFFFF;border:1px solid #E6E8EC'))}>{d}</span>)}</div>
        {row('9:00am', 'Sophie M.', 'Full Head Colour', 'Mia', '#7C5CF5')}
        {row('10:30am', 'Sam T.', "Men's Cut", 'Jordan', '#1D6FC4')}
        {row('11:15am', 'Lena K.', 'Blow Wave', 'Priya', '#12805C')}
        {row('1:00pm', 'Jess W.', 'Gel Manicure', 'Ella', '#B3226B')}
      </div>
    );
  }
  const line = (a: string, b: string, big?: boolean) => <div key={a} style={S('display:flex;justify-content:space-between;gap:12px;padding:' + (big ? 12 : 10) + 'px 0;border-top:1px solid #EEF0F3;' + (big ? 'font-size:18px;font-weight:600' : 'font-size:14.5px'))}><span style={S(big ? '' : 'color:#5E6673')}>{a}</span><span style={S('font-weight:' + (big ? 600 : 500))}>{b}</span></div>;
  return (
    <div className={cls} style={S(frame)} aria-hidden="true">
      <div style={S(CARD(20, 16, 0))}>
        <div style={S('display:flex;align-items:center;gap:10px;padding-bottom:12px')}><span style={S('width:36px;height:36px;border-radius:999px;background:#E9EBEF;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600')}>SM</span><span><span style={S('display:block;font-weight:600;font-size:14.5px')}>Sophie M.</span><span style={S('display:block;font-size:13px;color:#5E6673')}>With Mia, today</span></span></div>
        {line('Full Head Colour', '$160')}{line('Shampoo, 300 ml', '$32')}{line('Tip', '$10')}{line('Total', '$202', true)}
      </div>
      <span style={S(BLACK + ';height:48px;flex:0 0 auto;margin-top:auto')}>Take payment</span>
    </div>
  );
}

/** Pick how many people work there; the price follows, in a black card like the picked service on the booking page. */
function Price({ m, n, setN }: { m: boolean; n: number; setN: (n: number) => void }) {
  const total = n === 1 ? 24 : 19 * n;
  return (
    <div style={S('display:flex;flex-direction:column;gap:14px')}>
      <div role="radiogroup" aria-label="How many stylists" style={S('display:flex;gap:8px')}>
        {[1, 2, 3, 4, 5, 6].map((k) => <button key={k} type="button" role="radio" aria-checked={n === k} onClick={() => setN(k)} style={S('flex:1 1 0;min-width:0;height:' + (m ? 40 : 44) + 'px;border-radius:999px;font:inherit;font-size:14.5px;font-weight:500;cursor:pointer;transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease),border-color var(--t-fast) var(--ease);' + (n === k ? 'background:#0E1116;color:#FFFFFF;border:1px solid #0E1116' : 'background:#FFFFFF;color:#0E1116;border:1px solid #E6E8EC'))}>{k === 6 ? '6+' : k}</button>)}
      </div>
      <div style={S('box-sizing:border-box;border-radius:20px;background:#0E1116;color:#FFFFFF;padding:' + (m ? 20 : 22) + 'px;display:flex;flex-direction:column;gap:6px')}>
        <span style={S('font-size:13.5px;color:#C4C9D2')}>{n === 1 ? 'Solo' : n === 6 ? 'Team of 6 or more' : 'Team of ' + n}</span>
        <div style={S('display:flex;align-items:baseline;gap:8px;flex-wrap:wrap')}>
          <span aria-live="polite" style={S('font-size:' + (m ? 40 : 44) + 'px;line-height:1;font-weight:600;letter-spacing:-0.03em;font-variant-numeric:tabular-nums')}>${total}</span>
          <span style={S('color:#C4C9D2;font-size:15px')}>+ GST a month</span>
        </div>
        <span style={S('font-size:14px;color:#C4C9D2')}>{n === 1 ? 'One stylist at $24 + GST' : n === 6 ? '$19 + GST per stylist' : n + ' stylists at $19 + GST each'}</span>
      </div>
    </div>
  );
}

/** The price card: on a computer it sits beside the page with Get started; on a phone the bottom bar has the button. */
function PriceCard({ m, go, title, sub }: { m: boolean; go: string; title: string; sub: string }) {
  const [n, setN] = useState(1);
  return (
    <section id="pricing" aria-label="Pricing" style={S(CARD(24, m ? 20 : 24, 16))}>
      <div><h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{title}</h2><p style={S(SUB + ';margin-top:4px;font-size:14px')}>{sub}</p></div>
      <Price m={m} n={n} setN={setN} />
      {!m && <Link href={go} style={S(BLACK)}>Get started</Link>}
    </section>
  );
}

function Head({ m, dash, go, goLabel }: { m: boolean; dash: string | null; go: string; goLabel: string }) {
  return (
    <header style={S('display:flex;align-items:center;justify-content:space-between;gap:12px')}>
      <Link href="/" aria-label="Blooma home" style={S('font-size:' + (m ? 20 : 22) + 'px;font-weight:600;letter-spacing:-0.02em;color:#0E1116;text-decoration:none')}>Blooma</Link>
      <nav aria-label="Main" style={S('display:flex;align-items:center;gap:10px')}>
        {!m && <Link href="/pricing" style={S(PILL(44) + ';color:#0E1116')}>Pricing</Link>}
        {(m || !dash) && <Link href={dash ?? '/sign-in'} style={S(PILL(m ? 40 : 44) + ';border:1px solid #E6E8EC;background:#FFFFFF;color:#0E1116')}>{dash ? 'Dashboard' : 'Sign in'}</Link>}
        {!m && <Link href={go} style={S(PILL(44) + ';background:#0E1116;color:#FFFFFF')}>{goLabel}</Link>}
      </nav>
    </header>
  );
}

function Foot({ m }: { m: boolean }) {
  const links = [['/pricing', 'Pricing'], ...LANDINGS.map((l) => [l.path, l.crumb]), ['/salon-software-hamilton', 'Hamilton'], ['/guides', 'Guides'], ['/privacy', 'Privacy'], ['/terms', 'Terms']];
  if (m) return (
    <footer style={S('display:flex;flex-direction:column;gap:16px;padding-top:24px;border-top:1px solid #E6E8EC')}>
      <div style={S('display:flex;flex-direction:column;gap:4px')}>
        <span style={S('font-size:16px;font-weight:600;letter-spacing:-0.02em')}>Blooma</span>
        <span style={S(SUB + ';font-size:14px')}>Booking software for salons, spas and barbers in New Zealand.</span>
      </div>
      <nav aria-label="Footer" style={S('display:flex;flex-wrap:wrap;gap:8px')}>
        {links.map(([href, t]) => <Link key={href} href={href} style={S(PILL(40) + ';border:1px solid #E6E8EC;background:#FFFFFF;color:#0E1116')}>{t}</Link>)}
      </nav>
    </footer>
  );
  return (
    <footer style={S('display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;color:#5E6673;font-size:13px')}>
      <span>Blooma. Booking software for salons, spas and barbers in New Zealand.</span>
      <span style={S('display:flex;flex-wrap:wrap;gap:8px 16px')}>{links.map(([href, t]) => <Link key={href} href={href} style={S('color:#5E6673;text-decoration:none')}>{t}</Link>)}</span>
    </footer>
  );
}

/** The page frame. Phone: the salon page's frame, scrolling inside the screen above a white bottom bar with the main button.
 *  Computer: two columns, with the price card staying beside the page as it scrolls, like "Your booking". */
/** Leaving a marketing page for another page of the site: the page's content fades out first (the header and bottom bar stay still), then
 *  the next page's content rises in (`mk-page`). Links that open in a new tab, jump within the page or go elsewhere are left alone. */
function useLeave() {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const onClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
    const href = a?.getAttribute('href') ?? '';
    if (!a || a.target || !href.startsWith('/') || href.startsWith('//')) return;
    const url = new URL(href, location.href);
    if (url.pathname === location.pathname) return;
    const page = ref.current?.querySelector<HTMLElement>('.mk-page');
    if (!page || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    page.classList.add('mk-leave');
    window.setTimeout(() => router.push(href), 220);
    // If the move is slow or cancelled, the page comes back rather than staying hidden.
    window.setTimeout(() => page.classList.remove('mk-leave'), 1500);
  };
  return { ref, onClickCapture };
}

function Frame({ m, go, goLabel, head, phone, main, aside, foot, bar = true }: { m: boolean; go: string; goLabel: string; head: ReactNode; phone: ReactNode; main: ReactNode; aside?: ReactNode; foot: ReactNode; bar?: boolean }) {
  const leave = useLeave();
  if (m) return (
    <div ref={leave.ref} onClickCapture={leave.onClickCapture} className="m-home" style={S('height:100dvh;display:flex;flex-direction:column;overflow:hidden;background:#F4F5F7;' + FONT)}>
      <main className="flow" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:20px 20px 28px;display:flex;flex-direction:column;gap:36px')}>
        {head}<div className="mk-page" style={S('display:flex;flex-direction:column;gap:36px')}>{phone}{foot}</div>
      </main>
      {bar && <div className="fe-b" style={S('flex:0 0 auto;padding:14px 20px 28px;background:#FFFFFF;border-top:1px solid #EEF0F3;display:flex;flex-direction:column;gap:12px')}><Link href={go} style={S(BLACK)}>{goLabel}</Link></div>}
    </div>
  );
  return (
    <div ref={leave.ref} onClickCapture={leave.onClickCapture} style={S('min-height:100vh;background:#F4F5F7;' + FONT)}>
      <div className="flow" style={S('max-width:1100px;margin:0 auto;box-sizing:border-box;padding:32px 32px 48px;display:flex;flex-direction:column;gap:40px')}>
        {head}
        <div className="mk-page" style={S('display:flex;flex-direction:column;gap:40px')}>
        <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px')}>
          <div style={S('flex:999 1 400px;min-width:0;display:flex;flex-direction:column;gap:56px' + (aside ? '' : ';max-width:760px'))}>{main}</div>
          {aside && <aside aria-label="Pricing" style={S('flex:1 1 320px;max-width:380px;min-width:0;position:sticky;top:24px')}>{aside}</aside>}
        </div>
        {foot}
        </div>
      </div>
    </div>
  );
}

export function HomeView({ dash = null, mobile = null }: { dash?: string | null; mobile?: boolean | null }) {
  const narrow = useNarrow(mobile);
  const m = narrow === true;
  const [show, setShow] = useState<Show>('book');
  const go = dash ?? REGISTER, goLabel = dash ? 'Open dashboard' : 'Get started';
  const h2 = (t: string) => <h2 style={S('margin:0;font-size:' + (m ? 24 : 30) + 'px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;text-wrap:balance')}>{t}</h2>;

  const head = <Head m={m} dash={dash} go={go} goLabel={goLabel} />;
  const hero = (
    <section aria-label="Intro" style={S('display:flex;flex-direction:column;gap:' + (m ? 14 : 18) + 'px')}>
      <span style={S('align-self:flex-start;display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 12px;border-radius:999px;background:#E7F6EF;color:#12805C;font-size:13px;font-weight:500')}><span aria-hidden="true" style={S('width:7px;height:7px;border-radius:999px;background:currentColor')} />For salons, spas and barbers in New Zealand</span>
      <h1 style={S('margin:0;font-size:' + (m ? 34 : 52) + 'px;line-height:1.05;font-weight:600;letter-spacing:-0.04em;text-wrap:balance')}>Less admin, more time for clients.</h1>
      <p style={S(SUB + ';font-size:' + (m ? 16 : 18) + 'px;max-width:560px')}>Online booking, a team calendar, reminders and checkout in one simple app.</p>
      <div style={S('display:flex;gap:10px;flex-wrap:wrap;margin-top:' + (m ? 2 : 6) + 'px')}>
        {!m && <Link href={go} style={S(BLACK)}>{goLabel}</Link>}
        <Link className="ghost" href={DEMO} style={S(OUTLINE + (m ? ';flex:1 1 auto' : ''))}>Try the demo salon</Link>
      </div>
    </section>
  );
  const tour = (
    <section aria-label="See it in action" style={S('display:flex;flex-direction:column;gap:16px')}>
      {m && h2('See it in action.')}
      <Tabs m={m} label="Show online booking, calendar or checkout" tabs={SHOW} value={show} onChange={setShow} />
      <div style={S('display:grid')}>{SHOW.map(([k]) => <Preview key={k === show ? k + '-on' : k} k={k} m={m} on={k === show} />)}</div>
      <div key={show} className="fade-in" style={S('display:flex;flex-direction:column;gap:6px;min-height:' + (m ? 96 : 72) + 'px')}>
        <h3 style={S('margin:0;font-size:18px;font-weight:600;letter-spacing:-0.02em')}>{SHOW_TEXT[show].t}</h3>
        <p style={S(SUB + ';font-size:15px')}>{SHOW_TEXT[show].d}</p>
      </div>
    </section>
  );
  const features = (
    <section id="features" aria-label="Features" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2('Everything the day needs, nothing it does not.')}
      <div style={S(m ? 'display:flex;flex-direction:column;gap:10px' : 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px')}>
        {FEATURES.map((f) => (
          <div key={f.t} style={S('display:flex;gap:12px;align-items:flex-start;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:18px;padding:16px')}>
            <span aria-hidden="true" style={S('flex:0 0 24px;width:24px;height:24px;margin-top:1px;border-radius:999px;background:#0E1116;display:flex;align-items:center;justify-content:center')}><Tick /></span>
            <span><span style={S('display:block;font-size:15px;font-weight:600')}>{f.t}</span><span style={S('display:block;margin-top:2px;color:#5E6673;font-size:14px;line-height:1.45')}>{f.d}</span></span>
          </div>
        ))}
      </div>
    </section>
  );
  const steps = (
    <section aria-label="How it works" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2('Live in an afternoon.')}
      <ol style={S('margin:0;padding:0;list-style:none;display:' + (m ? 'flex;flex-direction:column;gap:10px' : 'grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px'))}>
        {STEPS.map((s, i) => (
          <li key={s.t} style={S(CARD(18, 16, 10))}>
            <Bars n={i + 1} of={3} />
            <span style={S('font-size:13px;color:#5E6673')}>Step {i + 1} of 3</span>
            <span><span style={S('display:block;font-size:15px;font-weight:600')}>{s.t}</span><span style={S('display:block;margin-top:2px;color:#5E6673;font-size:14px')}>{s.d}</span></span>
          </li>
        ))}
      </ol>
      <Link href={go} style={S('display:flex;align-items:center;justify-content:space-between;gap:12px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:18px;padding:16px;text-decoration:none;color:#0E1116')}>
        <span><span style={S('display:block;font-size:15px;font-weight:600')}>Moving from another system?</span><span style={S('display:block;margin-top:2px;color:#5E6673;font-size:14px')}>Import your clients, services and upcoming appointments from a CSV file.</span></span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0E1116" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={S('flex:0 0 auto')}><path d="M9 6l6 6-6 6" /></svg>
      </Link>
    </section>
  );
  const pricing = <PriceCard m={m} go={go} title="Simple pricing" sub="How many stylists do you have?" />;
  const faq = <section id="faq" aria-label="Questions" style={S('display:flex;flex-direction:column;gap:16px')}>{h2('Questions, answered.')}<Faq items={LANDING_FAQ} m={m} /></section>;
  const foot = <Foot m={m} />;
  const kinds = (
    <section aria-label="Who it is for" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2('Made for your kind of business.')}
      <LinkList items={[...LANDINGS.map((l) => ({ href: l.path, t: l.h1.replace(/\.$/, '') })), { href: '/guides', t: 'Guides for salons, spas and barbers' }]} />
    </section>
  );
  return <Frame m={m} go={go} goLabel={goLabel} head={head} foot={foot} phone={<>{hero}{tour}{pricing}{features}{steps}{kinds}{faq}</>} main={<>{hero}{tour}{features}{steps}{kinds}{faq}</>} aside={pricing} />;
}

const INCLUDED = ['Calendar for the whole team', 'Online booking page', 'Email reminders and waitlist', 'Gift cards and packages', 'Checkout, sales and products', 'Reports and payroll'];

/** The pricing page. */
export function Pricing1View({ dash = null, mobile = null }: { dash?: string | null; mobile?: boolean | null }) {
  const narrow = useNarrow(mobile);
  const m = narrow === true;
  const go = dash ?? REGISTER, goLabel = dash ? 'Open dashboard' : 'Get started';
  const h2 = (t: string) => <h2 style={S('margin:0;font-size:' + (m ? 24 : 30) + 'px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;text-wrap:balance')}>{t}</h2>;
  const hero = (
    <section aria-label="Intro" style={S('display:flex;flex-direction:column;gap:' + (m ? 14 : 18) + 'px')}>
      <h1 style={S('margin:0;font-size:' + (m ? 34 : 52) + 'px;line-height:1.05;font-weight:600;letter-spacing:-0.04em;text-wrap:balance')}>Simple pricing.</h1>
      <p style={S(SUB + ';font-size:' + (m ? 16 : 18) + 'px;max-width:560px')}>Every feature is included. You only choose how many stylists you have. No contract, and no card needed to start.</p>
    </section>
  );
  const plan = (t: string, price: string, per: string) => (
    <div style={S(CARD(18, m ? 16 : 20, 8) + (m ? '' : ';flex:1 1 220px'))}>
      <span style={S('font-size:15px;font-weight:600')}>{t}</span>
      <div style={S('display:flex;align-items:baseline;gap:6px;flex-wrap:wrap')}><span style={S('font-size:' + (m ? 36 : 40) + 'px;line-height:1;font-weight:600;letter-spacing:-0.03em')}>{price}</span><span style={S('color:#5E6673;font-size:14px')}>{per}</span></div>
    </div>
  );
  const plans = (
    <section aria-label="Plans" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2('Two prices, nothing hidden.')}
      <div style={S(m ? 'display:flex;flex-direction:column;gap:10px' : 'display:flex;flex-wrap:wrap;gap:12px')}>{plan('Solo', '$24', '+ GST a month')}{plan('Team of 2 or more', '$19', '+ GST per stylist, a month')}</div>
    </section>
  );
  const included = (
    <section aria-label="Included" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2('Included in every plan.')}
      <div style={S(m ? 'display:flex;flex-direction:column;gap:10px' : 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px')}>
        {INCLUDED.map((t) => (
          <div key={t} style={S('display:flex;gap:12px;align-items:center;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:18px;padding:16px')}>
            <span aria-hidden="true" style={S('flex:0 0 24px;width:24px;height:24px;border-radius:999px;background:#0E1116;display:flex;align-items:center;justify-content:center')}><Tick /></span>
            <span style={S('font-size:15px;font-weight:500')}>{t}</span>
          </div>
        ))}
      </div>
    </section>
  );
  const fees = (
    <section aria-label="Card payments" style={S(CARD(18, 16, 4))}>
      <span style={S('font-size:15px;font-weight:600')}>Card payments</span>
      <span style={S(SUB + ';font-size:14px')}>{CARD_FEES}</span>
    </section>
  );
  const faq = <section id="faq" aria-label="Questions" style={S('display:flex;flex-direction:column;gap:16px')}>{h2('Questions, answered.')}<Faq items={PRICING_FAQ} m={m} /></section>;
  const price = <PriceCard m={m} go={go} title="Your price" sub="How many stylists do you have?" />;
  return <Frame m={m} go={go} goLabel={goLabel} head={<Head m={m} dash={dash} go={go} goLabel={goLabel} />} foot={<Foot m={m} />}
    phone={<>{hero}{price}{plans}{included}{fees}{faq}</>} main={<>{hero}{plans}{included}{fees}{faq}</>} aside={price} />;
}

/** The Hamilton page: the home page's pieces, told for Hamilton and Waikato salons. */
export function HamiltonView({ dash = null, mobile = null }: { dash?: string | null; mobile?: boolean | null }) {
  const narrow = useNarrow(mobile);
  const m = narrow === true;
  const go = dash ?? REGISTER, goLabel = dash ? 'Open dashboard' : 'Get started';
  const h2 = (t: string) => <h2 style={S('margin:0;font-size:' + (m ? 24 : 30) + 'px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;text-wrap:balance')}>{t}</h2>;
  const hero = (
    <section aria-label="Intro" style={S('display:flex;flex-direction:column;gap:' + (m ? 14 : 18) + 'px')}>
      <nav aria-label="Breadcrumb" style={S('font-size:13.5px;color:#5E6673')}><Link href="/" style={S('color:#5E6673;text-decoration:none')}>Home</Link> / <span>Hamilton</span></nav>
      <h1 style={S('margin:0;font-size:' + (m ? 34 : 52) + 'px;line-height:1.05;font-weight:600;letter-spacing:-0.04em;text-wrap:balance')}>Salon, spa and barber booking software for Hamilton.</h1>
      <p style={S(SUB + ';font-size:' + (m ? 16 : 18) + 'px;max-width:600px')}>One simple app for Hamilton and Waikato salons, spas and barbers: the team calendar, online booking, email reminders, a waitlist and checkout.</p>
      <div style={S('display:flex;gap:10px;flex-wrap:wrap;margin-top:' + (m ? 2 : 6) + 'px')}>
        {!m && <Link href={go} style={S(BLACK)}>{goLabel}</Link>}
        <Link className="ghost" href={DEMO} style={S(OUTLINE + (m ? ';flex:1 1 auto' : ''))}>Try the demo salon</Link>
      </div>
    </section>
  );
  const features = (
    <section aria-label="Features" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2('What you get.')}
      <div style={S(m ? 'display:flex;flex-direction:column;gap:10px' : 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px')}>
        {FEATURES.map((f) => (
          <div key={f.t} style={S('display:flex;gap:12px;align-items:flex-start;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:18px;padding:16px')}>
            <span aria-hidden="true" style={S('flex:0 0 24px;width:24px;height:24px;margin-top:1px;border-radius:999px;background:#0E1116;display:flex;align-items:center;justify-content:center')}><Tick /></span>
            <span><h3 style={S('margin:0;font-size:15px;font-weight:600')}>{f.t}</h3><span style={S('display:block;margin-top:2px;color:#5E6673;font-size:14px;line-height:1.45')}>{f.d}</span></span>
          </div>
        ))}
      </div>
    </section>
  );
  const fees = (
    <section aria-label="Card payments" style={S(CARD(18, 16, 4))}>
      <span style={S('font-size:15px;font-weight:600')}>Card payments</span>
      <span style={S(SUB + ';font-size:14px')}>{CARD_FEES}</span>
    </section>
  );
  const faq = <section id="faq" aria-label="Questions" style={S('display:flex;flex-direction:column;gap:16px')}>{h2('Questions from Hamilton salons.')}<Faq items={HAMILTON_FAQ} m={m} /></section>;
  const price = <PriceCard m={m} go={go} title="Pricing for Hamilton salons" sub="How many stylists do you have?" />;
  return <Frame m={m} go={go} goLabel={goLabel} head={<Head m={m} dash={dash} go={go} goLabel={goLabel} />} foot={<Foot m={m} />}
    phone={<>{hero}{price}{features}{fees}{faq}</>} main={<>{hero}{features}{fees}{faq}</>} aside={price} />;
}

const GAP = 'background:#FFF4E5;color:#7A4204;border-radius:6px;padding:2px 6px;font-weight:600';
const P = 'margin:0;color:#3A414C;font-size:15.5px;line-height:1.6';
function LegalBody({ part }: { part: Part }) {
  if (typeof part === 'string') return <p style={S(P)}>{part}</p>;
  if ('gap' in part) return <p style={S(P)}><mark style={S(GAP)}>[To fill in: {part.gap}]</mark></p>;
  return (
    <ul style={S(P + ';padding-left:22px;display:flex;flex-direction:column;gap:8px')}>
      {part.list.map((item, i) => <li key={i}>{typeof item === 'string' ? item : <mark style={S(GAP)}>[To fill in: {item.gap}]</mark>}</li>)}
    </ul>
  );
}

/** Privacy and terms: the page frame with one white card per section. */
export function LegalPage({ title, intro, updated, sections, dash = null, mobile = null }: { title: string; intro: string; updated: string; sections: Section[]; dash?: string | null; mobile?: boolean | null }) {
  const narrow = useNarrow(mobile);
  const m = narrow === true;
  const go = dash ?? REGISTER, goLabel = dash ? 'Open dashboard' : 'Get started';
  const body = <>
    <section aria-label="Intro" style={S('display:flex;flex-direction:column;gap:' + (m ? 12 : 14) + 'px')}>
      <h1 style={S('margin:0;font-size:' + (m ? 34 : 44) + 'px;line-height:1.05;font-weight:600;letter-spacing:-0.04em;text-wrap:balance')}>{title}</h1>
      <p style={S(SUB + ';font-size:14px')}>Last updated {updated}</p>
      <p style={S(P)}>{intro}</p>
    </section>
    <div style={S('display:flex;flex-direction:column;gap:12px')}>
      {sections.map((s) => (
        <section key={s.h} style={S(CARD(20, m ? 18 : 24, 12))}>
          <h2 style={S('margin:0;font-size:' + (m ? 19 : 21) + 'px;font-weight:600;letter-spacing:-0.02em')}>{s.h}</h2>
          {s.parts.map((part, i) => <LegalBody key={i} part={part} />)}
        </section>
      ))}
    </div>
  </>;
  return <Frame m={m} go={go} goLabel={goLabel} bar={false} head={<Head m={m} dash={dash} go={go} goLabel={goLabel} />} foot={<Foot m={m} />} phone={body} main={body} />;
}

// Search landing pages (hair, barbers, spas, beauty) and guides: the Hamilton page's pieces, each told for its own reader.
const Chev = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0E1116" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={S('flex:0 0 auto')}><path d="M9 6l6 6-6 6" /></svg>;
const LINK_CARD = 'display:flex;align-items:center;justify-content:space-between;gap:12px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:18px;padding:16px;text-decoration:none;color:#0E1116';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (d: string) => { const [y, mo, da] = d.split('-').map(Number); return `${da} ${MONTHS[mo - 1]} ${y}`; };

function Crumbs({ items }: { items: [string, string | null][] }) {
  return <nav aria-label="Breadcrumb" style={S('font-size:13.5px;color:#5E6673')}>{items.map(([t, href], i) => <span key={t}>{i > 0 && ' / '}{href ? <Link href={href} style={S('color:#5E6673;text-decoration:none')}>{t}</Link> : <span>{t}</span>}</span>)}</nav>;
}
function LinkList({ items }: { items: { href: string; t: string; d?: string }[] }) {
  return <div style={S('display:flex;flex-direction:column;gap:10px')}>{items.map((x) => (
    <Link key={x.href} href={x.href} style={S(LINK_CARD)}>
      <span><span style={S('display:block;font-size:15px;font-weight:600')}>{x.t}</span>{x.d && <span style={S('display:block;margin-top:2px;color:#5E6673;font-size:14px;line-height:1.45')}>{x.d}</span>}</span><Chev />
    </Link>))}</div>;
}
function useMk(mobile: boolean | null, dash: string | null) {
  const narrow = useNarrow(mobile);
  const m = narrow === true;
  const go = dash ?? REGISTER, goLabel = dash ? 'Open dashboard' : 'Get started';
  const h2 = (t: string) => <h2 style={S('margin:0;font-size:' + (m ? 24 : 30) + 'px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;text-wrap:balance')}>{t}</h2>;
  const h1 = (t: string, big = 52) => <h1 style={S('margin:0;font-size:' + (m ? 34 : big) + 'px;line-height:1.05;font-weight:600;letter-spacing:-0.04em;text-wrap:balance')}>{t}</h1>;
  return { m, go, goLabel, h2, h1, head: <Head m={m} dash={dash} go={go} goLabel={goLabel} />, foot: <Foot m={m} /> };
}
/** "Try Blooma": beside a guide on a computer, at its end on a phone (where the bottom bar has Get started). */
function TryCard({ m, go, goLabel }: { m: boolean; go: string; goLabel: string }) {
  return (
    <section aria-label="Try Blooma" style={S(CARD(24, m ? 20 : 24, 14))}>
      <div><h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Try Blooma</h2><p style={S(SUB + ';margin-top:4px;font-size:14px')}>Online booking, a team calendar, reminders and checkout. $24 + GST a month solo, or $19 + GST per stylist for teams. No card needed to start.</p></div>
      {!m && <Link href={go} style={S(BLACK)}>{goLabel}</Link>}
      <Link className="ghost" href={DEMO} style={S(OUTLINE)}>Try the demo salon</Link>
    </section>
  );
}

export function LandingView({ path, dash = null, mobile = null }: { path: string; dash?: string | null; mobile?: boolean | null }) {
  const L = findLanding(path);
  const { m, go, goLabel, h2, h1, head, foot } = useMk(mobile, dash);
  const hero = (
    <section aria-label="Intro" style={S('display:flex;flex-direction:column;gap:' + (m ? 14 : 18) + 'px')}>
      <Crumbs items={[['Home', '/'], [L.crumb, null]]} />
      {h1(L.h1)}
      <p style={S(SUB + ';font-size:' + (m ? 16 : 18) + 'px;max-width:600px')}>{L.intro}</p>
      <div style={S('display:flex;gap:10px;flex-wrap:wrap;margin-top:' + (m ? 2 : 6) + 'px')}>
        {!m && <Link href={go} style={S(BLACK)}>{goLabel}</Link>}
        <Link className="ghost" href={DEMO} style={S(OUTLINE + (m ? ';flex:1 1 auto' : ''))}>Try the demo salon</Link>
      </div>
    </section>
  );
  const cards = (
    <section aria-label="Features" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2(L.cardsTitle)}
      <div style={S(m ? 'display:flex;flex-direction:column;gap:10px' : 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px')}>
        {L.cards.map((f) => (
          <div key={f.t} style={S('display:flex;gap:12px;align-items:flex-start;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:18px;padding:16px')}>
            <span aria-hidden="true" style={S('flex:0 0 24px;width:24px;height:24px;margin-top:1px;border-radius:999px;background:#0E1116;display:flex;align-items:center;justify-content:center')}><Tick /></span>
            <span><h3 style={S('margin:0;font-size:15px;font-weight:600')}>{f.t}</h3><span style={S('display:block;margin-top:2px;color:#5E6673;font-size:14px;line-height:1.45')}>{f.d}</span></span>
          </div>
        ))}
      </div>
    </section>
  );
  const how = (
    <section aria-label={L.how.h} style={S(CARD(18, m ? 16 : 20, 6))}>
      <h2 style={S('margin:0;font-size:18px;font-weight:600;letter-spacing:-0.02em')}>{L.how.h}</h2>
      <p style={S(SUB + ';font-size:15px')}>{L.how.p}</p>
    </section>
  );
  const fees = (
    <section aria-label="Card payments" style={S(CARD(18, 16, 4))}>
      <span style={S('font-size:15px;font-weight:600')}>Card payments</span>
      <span style={S(SUB + ';font-size:14px')}>{CARD_FEES}</span>
    </section>
  );
  const faq = <section id="faq" aria-label="Questions" style={S('display:flex;flex-direction:column;gap:16px')}>{h2(L.faqTitle)}<Faq items={L.faq} m={m} /></section>;
  const guides = (
    <section aria-label="Guides" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2('Helpful guides.')}
      <LinkList items={[...L.guides.map((g) => findGuide(g)!).map((g) => ({ href: '/guides/' + g.slug, t: g.h1.replace(/\.$/, ''), d: g.description })), { href: '/pricing', t: 'See pricing', d: 'Every feature included. You only choose how many people take bookings.' }]} />
    </section>
  );
  const price = <PriceCard m={m} go={go} title={L.priceTitle} sub="How many people take bookings?" />;
  return <Frame m={m} go={go} goLabel={goLabel} head={head} foot={foot}
    phone={<>{hero}{cards}{price}{how}{fees}{faq}{guides}</>} main={<>{hero}{cards}{how}{fees}{faq}{guides}</>} aside={price} />;
}

/** One guide: an article in white cards, one per section, like privacy and terms. */
export function GuideView({ slug, dash = null, mobile = null }: { slug: string; dash?: string | null; mobile?: boolean | null }) {
  const g = findGuide(slug)!;
  const { m, go, goLabel, h2, h1, head, foot } = useMk(mobile, dash);
  const body = <>
    <section aria-label="Intro" style={S('display:flex;flex-direction:column;gap:' + (m ? 12 : 14) + 'px')}>
      <Crumbs items={[['Home', '/'], ['Guides', '/guides'], [g.h1.replace(/\.$/, ''), null]]} />
      {h1(g.h1, 44)}
      <p style={S(SUB + ';font-size:14px')}>Updated <time dateTime={g.updated}>{longDate(g.updated)}</time> · {g.minutes} min read</p>
      <p style={S(P + ';font-size:' + (m ? 16 : 17) + 'px')}>{g.intro}</p>
    </section>
    <div style={S('display:flex;flex-direction:column;gap:12px')}>
      {g.sections.map((s) => (
        <section key={s.h} style={S(CARD(20, m ? 18 : 24, 12))}>
          <h2 style={S('margin:0;font-size:' + (m ? 19 : 21) + 'px;font-weight:600;letter-spacing:-0.02em')}>{s.h}</h2>
          {s.parts.map((part, i) => <LegalBody key={i} part={part} />)}
        </section>
      ))}
    </div>
    <section id="faq" aria-label="Questions" style={S('display:flex;flex-direction:column;gap:16px')}>{h2('Quick answers.')}<Faq items={g.faq} m={m} /></section>
    <section aria-label="Read next" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2('Read next.')}
      <LinkList items={[...g.links.map(([href, t]) => ({ href, t })), ...GUIDES.filter((x) => x.slug !== slug).slice(0, 2).map((x) => ({ href: '/guides/' + x.slug, t: x.h1.replace(/\.$/, '') }))]} />
    </section>
  </>;
  const tryCard = <TryCard m={m} go={go} goLabel={goLabel} />;
  return <Frame m={m} go={go} goLabel={goLabel} head={head} foot={foot} phone={<>{body}{tryCard}</>} main={body} aside={tryCard} />;
}

/** The guides list, with the pages for each kind of business. */
export function GuidesView({ dash = null, mobile = null }: { dash?: string | null; mobile?: boolean | null }) {
  const { m, go, goLabel, h2, h1, head, foot } = useMk(mobile, dash);
  const body = <>
    <section aria-label="Intro" style={S('display:flex;flex-direction:column;gap:' + (m ? 14 : 18) + 'px')}>
      <Crumbs items={[['Home', '/'], ['Guides', null]]} />
      {h1('Guides for salons, spas and barbers.')}
      <p style={S(SUB + ';font-size:' + (m ? 16 : 18) + 'px;max-width:600px')}>Plain advice on running the front of house: fewer no-shows, online booking, switching systems and selling gift cards and packages.</p>
    </section>
    <section aria-label="Guides" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2('All guides.')}
      <LinkList items={GUIDES.map((g) => ({ href: '/guides/' + g.slug, t: g.h1.replace(/\.$/, ''), d: g.description }))} />
    </section>
    <section aria-label="Blooma for your business" style={S('display:flex;flex-direction:column;gap:16px')}>
      {h2('Blooma for your business.')}
      <LinkList items={[...LANDINGS.map((l) => ({ href: l.path, t: l.h1.replace(/\.$/, '') })), { href: '/salon-software-hamilton', t: 'Booking software for Hamilton' }]} />
    </section>
  </>;
  const tryCard = <TryCard m={m} go={go} goLabel={goLabel} />;
  return <Frame m={m} go={go} goLabel={goLabel} head={head} foot={foot} phone={<>{body}{tryCard}</>} main={body} aside={tryCard} />;
}
