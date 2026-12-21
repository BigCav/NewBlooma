'use client';
// The customer checkout: services, team member, time, details, summary. The step screens are the same ones the salon uses in its own "new appointment" sheet.
// On a computer it is a page (steps on the left, "Your booking" on the right); on a phone it is a full-screen step flow with the button pinned at the bottom.
// Changing the services or the team member from the summary sends the customer back through the time step before the summary, because lengths and availability change.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DayStrip, TimeGrid } from '@/components/DayTimePicker';
import { Avatar, BACK, BLACK, CLOSE, FIELD_IN, Field, FieldError, Icon, INPUT, OUTLINE, PasswordInput, RING, SwitchRow, dim } from '@/components/ui';
import { MONTHS_FULL, addDaysYmd, dayInfo } from '@/lib/cal';
import { clockStr, clock12, duration, makeMoney, timeRange } from '@/lib/display';
import { firstName } from '@/lib/people';
import { checkPhone, phoneInput } from '@/lib/phone';
import { TONE } from '@/lib/tones';
import { S } from '../../../(dash)/calendar/pickers';
import { DetailRows, ICONS, StepShell, TICK_ON } from '../../../(dash)/calendar/wizardUi';
import { AcctChip } from '../SalonHeader';
import { OpenPill, areaOf } from '../parts';
import { MenuList } from '../MenuList';
import { BookSkeleton, panelFor } from '../BookSkeleton';
import { reducedMotion, shimmerLead, shimmerLeft } from '../bookMove';
import { SummaryBar, SvcPick } from './pick';
import { useAppEnter } from '@/components/Motion';
import { requestClientReset } from '../account/actions';
import { checkAccountCode, clientSignIn, clientSignOut, emailHasAccount, sendAccountCode, freeDays, nextAvailable, publicBook, publicSlots, publicWaitlist, type Account, type Slot } from './actions';

type Svc = { id: string; name: string; desc: string; cat: string; dur: number; cents: number };
type Addon = Svc & { parents: string[] };
type Member = { id: string; name: string; role: string; photo?: string | null; svc: string[] };
type Props = {
  slug: string; name: string; address: string; tz: string; currency: string;
  services: Svc[]; addons: Addon[]; cats: string[]; team: Member[]; hours: ({ from: string; to: string } | null)[];
  today: string; nowMin: number; autoConfirm: boolean; windowDays: number; emailOn: boolean; preselect: string; preStaff: string; openCat: string; account: Account | null;
};
type Kind = 'services' | 'extras' | 'team' | 'time' | 'details' | 'summary';
const TITLES: Record<Kind, string> = { services: 'Choose your services', extras: 'Add an extra', team: 'Choose a team member', time: 'Pick a date and time', details: 'Your details', summary: 'Check and confirm' };
/**
 * The details step for someone who isn't signed in starts with their email. One Blooma account works at every salon, so an email that
 * already has one goes on to its password (or a reset link); a new email goes on to the rest of the form, where they can make an account.
 */
type DStep = 'email' | 'password' | 'reset' | 'sent' | 'form' | 'code';
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** Keeps something mounted while it animates away. `ms` must be at least as long as the closing animation (--t-base, 0.2s). */
function usePresence(open: boolean, ms = 240) {
  const [mounted, setMounted] = useState(open);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (open) { setMounted(true); setLeaving(false); return; }
    if (!mounted) return;
    setLeaving(true);
    const t = setTimeout(() => { setMounted(false); setLeaving(false); }, ms);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return { mounted: mounted || open, leaving: leaving && !open };
}

/** Opens and closes a block of content smoothly (height and fade both ways). */
function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const { mounted } = usePresence(open, 240);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!open) { setOn(false); return; }
    let a = 0, b = 0;
    a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setOn(true)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [open]);
  if (!mounted) return null;
  return (
    <div style={S('display:grid;transition:grid-template-rows var(--t-base) var(--ease),opacity var(--t-base) var(--ease);grid-template-rows:' + (on ? '1fr' : '0fr') + ';opacity:' + (on ? 1 : 0))}>
      <div style={S('overflow:hidden;min-height:0')}>{children}</div>
    </div>
  );
}

/** A full-screen page that slides in over the checkout and slides back out, leaving the steps exactly as they were. */
function Overlay({ open, children }: { open: boolean; children: ReactNode }) {
  const { mounted, leaving } = usePresence(open, 240);
  if (!mounted) return null;
  return <div className={leaving ? 'bk-page-out' : 'bk-page-in'} style={S('position:fixed;top:0;right:0;bottom:0;left:0;z-index:60;background:#F4F5F7')}>{children}</div>;
}

/** How many steps the booking opens with: services, then extras when the chosen service has any, then the team member (shown even
 *  when only one person does it, already picked), then the time, details and summary. The loading screen works this out the same way (see layout.tsx). */
function firstSteps(p: Props) {
  if (!p.preselect) return 5;
  const extras = p.addons.some((a) => a.parents.includes(p.preselect));
  return 5 + (extras ? 1 : 0);
}

/** The booking steps. The full loading skeleton stays on top until it has been on screen long enough to read, then fades off so the
 *  real step fades in over it. */
export function BookFlow(p: Props) {
  const [veil, setVeil] = useState<'on' | 'out' | null>('on');
  const [lead] = useState(() => shimmerLead());
  useEffect(() => {
    if (reducedMotion()) { shimmerLeft(); setVeil(null); return; }
    const wait = shimmerLeft();
    const a = window.setTimeout(() => setVeil('out'), wait);
    const b = window.setTimeout(() => setVeil(null), wait + 2500);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, []);
  return (<>
    <Flow {...p} />
    {veil && <div className={'bk-veil' + (veil === 'out' ? ' bk-veil-out' : '')} aria-hidden="true" onAnimationEnd={(e) => { if (e.target === e.currentTarget) setVeil(null); }}>
      <BookSkeleton slide={lead > 0} delay={lead} steps={firstSteps(p)} panel={panelFor(!!p.preselect, !!p.preStaff)} />
    </div>}
  </>);
}

function Flow(p: Props) {
  const router = useRouter();
  /** Back to the salon's page without reloading the whole site: the steps slide out to the right and the salon page slides back in from the left.
   *  Opened from the salon page, this steps back in history (so the phone's back button does not return here, and the page comes straight from cache). */
  const from = useRef<string | null>(null);
  useEffect(() => {
    try { from.current = sessionStorage.getItem('bk-from'); sessionStorage.removeItem('bk-from'); } catch { /* private mode */ }
  }, [p.slug]);
  // While the steps are open this marks it, so the salon page knows it is being returned to however the customer leaves (close, back button or the phone's
  // back gesture). The mark is cleared after the next page has drawn, so a later visit to the salon page does not replay the slide.
  useLayoutEffect(() => { try { sessionStorage.setItem('bk-open', p.slug); } catch { /* private mode */ } }, [p.slug]);
  useEffect(() => {
    const clear = () => { try { sessionStorage.removeItem('bk-open'); } catch { /* private mode */ } };
    // Leaving the site or reloading also clears it, so a later visit to the salon page starts fresh.
    window.addEventListener('pagehide', clear);
    return () => { window.removeEventListener('pagehide', clear); clear(); };
  }, []);
  const leaving = useRef(false);
  const home = () => {
    if (leaving.current) return;
    leaving.current = true;
    try { sessionStorage.setItem('bk-back', p.slug); } catch { /* private mode */ }
    const back = from.current === '/b/' + p.slug && window.history.length > 1;
    // Opened straight from a link, the salon page has to load first: the steps stay up until it arrives and then it slides in,
    // rather than sliding the steps away onto an empty screen.
    if (!back) { router.push('/b/' + p.slug); window.setTimeout(() => { leaving.current = false; }, 2500); return; }
    const go = () => router.back();
    const root = document.querySelector('.bk-root');
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { go(); return; }
    root.classList.add('bk-close');
    window.setTimeout(go, 250);
    // If the move is slow or does not happen, the steps come back rather than staying hidden.
    window.setTimeout(() => { root.classList.remove('bk-close'); leaving.current = false; }, 2500);
  };
  const money = useMemo(() => makeMoney(p.currency), [p.currency]);
  const [narrow, setNarrow] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width:767px)');
    const f = () => setNarrow(mq.matches);
    f(); mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);

  /* ---------- what the customer has chosen ---------- */
  const [sel, setSel] = useState<string[]>(p.preselect ? [p.preselect] : []);
  const [staff, setStaff] = useState(p.preStaff);
  // Booked through a team member's profile: the services step lists only what they do, until the customer asks to see everything.
  const [mineOnly, setMineOnly] = useState(!!p.preStaff);
  const days = useMemo(() => Array.from({ length: Math.min(p.windowDays, 57) }, (_, i) => {
    const d = dayInfo(addDaysYmd(p.today, i));
    return { ymd: d.ymd, abbr: d.abbr, num: d.num, month: d.month, full: d.full, weekday: d.weekday, closed: !p.hours[d.wd] };
  }), [p.today, p.windowDays, p.hours]);
  const firstOpen = days.find((d, i) => { const t = p.hours[dayInfo(d.ymd).wd]; return !!t && (i > 0 || p.nowMin < toMin(t.to)); })?.ymd ?? days[0].ymd;
  const [day, setDay] = useState(firstOpen);
  const [slotKey, setSlotKey] = useState('');
  const [min, setMin] = useState<number | null>(null);
  const [acct, setAcct] = useState<Account | null>(p.account);
  const [form, setForm] = useState({ name: p.account?.name ?? '', email: p.account?.email ?? '', phone: p.account?.phone ?? '', notes: '' });
  const [mk, setMk] = useState(false);
  const [save, setSave] = useState(false);
  const [savePw, setSavePw] = useState('');
  const pwRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!save) return;
    // Wait for the field to open (it grows over 0.2 seconds), then scroll it into view.
    const t = setTimeout(() => pwRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
    return () => clearTimeout(t);
  }, [save]);
  const [showPw, setShowPw] = useState(false);
  const [hp, setHp] = useState('');
  // Forgetting a password never costs a customer the booking they were making: the reset link opens in a new tab and this one waits.
  const [dstep, setDstepRaw] = useState<DStep>(p.account ? 'form' : 'email');
  const [dDir, setDDir] = useState('');
  const [au, setAu] = useState({ pw: '', show: false, busy: false });
  const D_ORDER: DStep[] = ['email', 'password', 'reset', 'sent', 'form', 'code'];
  // Making an account for an email a salon already knows needs the code we email. `codeOk` is the code that was checked, for that email.
  const [code, setCode] = useState('');
  const [codeOk, setCodeOk] = useState<{ email: string; code: string } | null>(null);
  const setDstep = (d: DStep) => { setDDir(D_ORDER.indexOf(d) < D_ORDER.indexOf(dstep) ? 'bk-slide-b' : 'bk-slide-f'); setDstepRaw(d); setError(''); setAu((a) => ({ ...a, pw: '', show: false, busy: false })); };
  const [wl, setWl] = useState({ open: false, done: false, name: '', phone: '', error: '' });
  // On a phone the waitlist is its own page, opened from a round button beside the close button on the time step.
  const [wlPage, setWlPage] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ staffName: string; email: string; ics?: string; note: string; forms?: { names: string[]; url: string; ask: boolean }; when: string; day: string; services: string; total: string; items: { id: string; name: string; dur: number; cents: number }[]; dur: number } | null>(null);

  const all = [...p.services, ...p.addons];
  const list = all.filter((s) => sel.includes(s.id));
  const mains = list.filter((s) => !p.addons.some((a) => a.id === s.id));
  const totalDur = list.reduce((a, s) => a + s.dur, 0);
  const totalCents = list.reduce((a, s) => a + s.cents, 0);
  // Only one person can do what was chosen (a solo salon, or one specialist): they are picked for the customer, and the team step still
  // shows so the customer sees who will do it.
  const able = sel.length ? p.team.filter((t) => mains.every((s) => t.svc.includes(s.id))) : [];
  const lone = able.length === 1 ? able[0].id : null;
  // Nobody on the team does everything chosen: it cannot be booked as one visit.
  const noOne = sel.length > 0 && able.length === 0;
  const who = lone ?? staff;
  const member = p.team.find((t) => t.id === who);
  // Extras that go with a chosen service get a step of their own right after the services, so they are not missed.
  const extrasOn = p.addons.filter((a) => a.parents.some((id) => mains.some((m) => m.id === id)));
  const kinds: Kind[] = ['services', ...(extrasOn.length ? ['extras' as const] : []), 'team', 'time', 'details', 'summary'];
  const [kind, setKind] = useState<Kind>('services');
  const here: Kind = kinds.includes(kind) ? kind : 'time';
  const stepNo = kinds.indexOf(here);
  // On a computer only the step's title and body fade, once per step (the header, progress bar and "Your booking" card stay still); the
  // finished screen fades the whole page; on a phone the step shell slides instead. The finished-screen key waits until we know which
  // one this is, so loading the page on a computer does not fade it a second time.
  useAppEnter('steps', narrow === false);
  const stepId = here + (done ? '-done' : '');
  const lastStep = useRef(stepId);
  const fadeStep = useRef(false);
  if (lastStep.current !== stepId) { fadeStep.current = true; lastStep.current = stepId; }

  /* ---------- open times ---------- */
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(false);
  const [slotErr, setSlotErr] = useState('');
  const slotsKey = day + '|' + sel.join(',') + '|' + who;
  const [got, setGot] = useState('');
  const [timeNote, setTimeNote] = useState('');
  const req = useRef(0);
  const hoursToday = p.hours[dayInfo(day).wd];
  const minRef = useRef<number | null>(null);
  minRef.current = min;
  // The time step opens on the first day that still has a free time for these services and this person, not just the first open day.
  // Every day with no free time (closed, fully booked, or already over today) is greyed out and cannot be tapped. Once the customer taps
  // a day themselves, or has a time picked, their choice stays, unless a change of services or person leaves that day with no free time.
  const dayKey = sel.join(',') + '|' + who;
  const [free, setFree] = useState<{ k: string; list: string[] | null }>({ k: '', list: null });
  const ownDay = useRef(false);
  useEffect(() => {
    if (!sel.length || !who) return;
    let live = true;
    freeDays(p.slug, sel, who, days[0].ymd, days[days.length - 1].ymd).then((list) => { if (live) setFree({ k: dayKey, list }); }).catch(() => { if (live) setFree({ k: dayKey, list: null }); });
    return () => { live = false; };
  }, [p.slug, dayKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (free.k !== dayKey || !free.list?.length || min !== null) return;
    const stay = ownDay.current && free.list.includes(day);
    if (!stay && free.list[0] !== day) { setDay(free.list[0]); setSlotKey(''); }
  }, [free, dayKey, min]); // eslint-disable-line react-hooks/exhaustive-deps
  // The last answer stays on screen while a new one loads, so greyed days change once rather than flashing back to white.
  const freeSet = free.list ? new Set(free.list) : null;
  const stripDays = freeSet ? days.map((d) => ({ ...d, closed: d.closed || !freeSet.has(d.ymd) })) : days;
  const findingDay = !!sel.length && !!who && free.k !== dayKey && !ownDay.current && min === null;
  useEffect(() => {
    if (!sel.length || !who || !hoursToday) { setSlots([]); setLoading(false); setSlotErr(''); setGot(slotsKey); return; }
    const id = ++req.current; setLoading(true); setSlotErr('');
    publicSlots(p.slug, day, sel, who).then((r) => {
      if (id !== req.current) return;
      setSlots(r.slots); setSlotErr(r.error ?? ''); setLoading(false); setGot(slotsKey);
      // A time picked earlier stays picked if it can still be booked with these services; otherwise it is dropped and the customer is told.
      const m = minRef.current;
      if (m !== null) {
        const k = r.slots.find((s) => s.min === m)?.key;
        if (k) setSlotKey(k); else { setMin(null); setSlotKey(''); setTimeNote('That time is no longer free for these services. Please pick another.'); }
      }
    }).catch(() => { if (id !== req.current) return; setSlots([]); setSlotErr('Could not load times. Please try again.'); setLoading(false); setGot(slotsKey); });
  }, [p.slug, sel.join(','), who, day, hoursToday ? 1 : 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = new Map(slots.map((s) => [s.min, s.key]));
  const grid = useMemo(() => {
    if (!hoursToday) return [] as number[];
    const set = new Set<number>(); for (let m = toMin(hoursToday.from); m < toMin(hoursToday.to); m += 30) set.add(m);
    for (const s of slots) set.add(s.min);
    return [...set].sort((a, b) => a - b);
  }, [hoursToday, slots]);

  // The "next available" line is tied to the services and team member it was looked up for, so it never shows an old answer under a new name.
  const nextKey = sel.join(',') + '|' + (who && who !== 'any' ? who : 'any');
  const [nextAt, setNextAt] = useState<{ k: string; v: string | null }>({ k: '', v: null });
  useEffect(() => { let live = true; if (!sel.length) { setNextAt({ k: nextKey, v: null }); return; } nextAvailable(p.slug, sel, who && who !== 'any' ? who : undefined).then((l) => { if (live) setNextAt({ k: nextKey, v: l }); }).catch(() => { if (live) setNextAt({ k: nextKey, v: null }); }); return () => { live = false; }; }, [p.slug, nextKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- moving between steps ---------- */
  // From the summary a row opens its step ("ret"). Coming back, the customer first passes through whatever the change makes necessary (the team member, then the time).
  const [ret, setRet] = useState(false);
  const [queue, setQueue] = useState<Kind[]>([]);
  const entry = useRef<{ sel: string[]; who: string }>({ sel: [], who: '' });
  const goto = (k: Kind) => { setError(''); setKind(k); };
  // Each new step opens at the top. Not the first one: it opens where the list put it, which is where the loading screen showed it.
  const opened = useRef(false);
  useEffect(() => { if (!opened.current) { opened.current = true; return; } window.scrollTo(0, 0); document.querySelectorAll('.bk-scroll, .step-body').forEach((el) => { el.scrollTop = 0; }); }, [here, done]);
  const jump = (k: Kind) => { entry.current = { sel: [...sel], who }; setRet(true); setQueue([]); goto(k); };

  const detailsError = () => {
    if (!acct && dstep !== 'form' && dstep !== 'code') return dstep === 'email' ? 'Add your email to carry on.' : 'Sign in to carry on.';
    if (!form.name.trim()) return 'Please add your name.';
    if (!/\S+@\S+\.\S+/.test(form.email)) return 'Please add a valid email so we can confirm your booking.';
    if (!(acct && acct.phone)) { const ph = checkPhone(form.phone, true); if (ph.error) return ph.error; }
    if (!acct && save && savePw.length < 8) return 'Choose a password with at least 8 characters.';
    return '';
  };
  const problem = (k: Kind) => k === 'services' ? (sel.length ? '' : 'Choose a service.') : k === 'team' ? (noOne ? 'Nobody on the team does all of these in one visit. Take a service off, or book them separately.' : who ? '' : 'Choose a team member.') : k === 'time' ? (slotKey ? '' : 'Choose a time.') : k === 'details' ? detailsError() : '';
  const forward = () => {
    if (here === 'details' && !acct && dstep !== 'form') { void detailsNext(); return; }
    // Making an account: an email the salons already know needs the emailed code first. Checked once the rest of the form is right.
    if (here === 'details' && !acct && save && !(codeOk && codeOk.email === form.email.trim().toLowerCase())) { if (!detailsError()) { void detailsNext(); return; } }
    const e = problem(here);
    if (e) { setError(e); return; }
    advance();
  };
  /** On to the next step (or back to the summary when a change was made from there). */
  const advance = () => {
    if (ret) {
      if (queue.length) { const [n, ...rest] = queue; setQueue(rest); goto(n); return; }
      // The services or the person changed: the time has to be chosen again (the old one is kept if it still works), then back to the summary.
      const changed = !same(entry.current.sel, sel) || entry.current.who !== who;
      if (changed && here !== 'time' && here !== 'details') {
        entry.current = { sel: [...sel], who };
        const need: Kind[] = [...(here === 'services' && kinds.includes('extras') ? ['extras' as const] : []), ...((!who || noOne) && kinds.includes('team') && here !== 'team' ? ['team' as const] : []), 'time'];
        if (need.length > 1) { setQueue(need.slice(1)); }
        goto(need[0]); return;
      }
      setRet(false); goto('summary'); return;
    }
    goto(kinds[Math.min(kinds.length - 1, stepNo + 1)]);
  };
  const back = () => {
    if (done) { home(); return; }
    // Inside the details step, back steps back within it first: from the code to the form, from signing in to the email.
    if (here === 'details' && !acct && (dstep === 'code' || dstep === 'password' || dstep === 'reset' || dstep === 'sent')) { setDstep(dstep === 'code' ? 'form' : dstep === 'sent' || dstep === 'reset' ? 'password' : 'email'); return; }
    if (ret) { forward(); return; }
    if (stepNo > 0) goto(kinds[stepNo - 1]); else home();
  };

  /* ---------- choosing ---------- */
  const toggle = (id: string) => {
    let next = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
    // An extra only stays ticked while a service it goes with is still chosen.
    next = next.filter((x) => { const a = p.addons.find((y) => y.id === x); return !a || a.parents.some((pid) => next.includes(pid)); });
    const m = p.team.find((t) => t.id === staff);
    if (m && !next.filter((x) => !p.addons.some((a) => a.id === x)).every((x) => m.svc.includes(x))) setStaff('');
    setSel(next); setError(''); setTimeNote('');
  };
  // The whole menu is one list under category headings, like the salon's page. A service picked there (or a category opened from it) opens in view,
  // set before the first paint by the list itself, exactly where the loading screen showed it.
  const startCat = (p.preselect && p.services.find((x) => x.id === p.preselect)?.cat) || p.openCat || '';
  const mineOf = mineOnly && p.preStaff && staff === p.preStaff ? p.team.find((t) => t.id === p.preStaff) : undefined;
  const shownSvc = mineOf ? p.services.filter((x) => mineOf.svc.includes(x.id)) : p.services;
  const shownCats = mineOf ? p.cats.filter((c) => shownSvc.some((x) => x.cat === c)) : p.cats;
  const whenText = min !== null ? timeRange(clock12(min), clock12(min + totalDur)) : '';
  const whenFull = (m: number) => dayInfo(day).full + ', ' + timeRange(clock12(m), clock12(m + totalDur));

  const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  /** Continue on the details step before the form: check the email, sign in, or send a reset link. */
  const detailsNext = async () => {
    if (au.busy) return;
    if (dstep === 'sent') { setDstep('password'); return; }
    if (dstep === 'form' || dstep === 'code') {
      const email = form.email.trim().toLowerCase();
      if (dstep === 'code' && code.replace(/\D/g, '').length !== 6) { setError('Enter the 6 digit code from the email.'); return; }
      setAu((a) => ({ ...a, busy: true })); setError('');
      try {
        if (dstep === 'form') {
          const r = await sendAccountCode(p.slug, email);
          if (r.error) { setError(r.error); return; }
          if (!r.needed) { setCodeOk({ email, code: '' }); advance(); return; }
          setCode(''); setDstep('code');
        } else {
          const r = await checkAccountCode(email, code);
          if (r.error) { setError(r.error); return; }
          setCodeOk({ email, code: code.replace(/\D/g, '') }); setDstep('form'); advance();
        }
      } catch { setError('Something went wrong. Please try again.'); } finally { setAu((a) => ({ ...a, busy: false })); }
      return;
    }
    if (!EMAIL_OK.test(form.email.trim())) { setError('Enter a valid email address.'); return; }
    if (dstep === 'password' && !au.pw) { setError('Enter your password.'); return; }
    setAu((a) => ({ ...a, busy: true })); setError('');
    try {
      if (dstep === 'email') {
        const r = await emailHasAccount(form.email);
        if (r.error) { setError(r.error); return; }
        setDstep(r.account ? 'password' : 'form');
      } else if (dstep === 'password') {
        const r = await clientSignIn({ slug: p.slug, email: form.email, password: au.pw });
        if (r.error || !r.account) { setError(r.error ?? 'Email or password is incorrect.'); return; }
        setAcct(r.account); setForm((f) => ({ ...f, name: r.account!.name, email: r.account!.email, phone: r.account!.phone })); setSave(false); setSavePw('');
        setDstep('form');
        router.refresh(); // the header picks up the account chip
      } else if (dstep === 'reset') {
        const r = await requestClientReset(p.slug, form.email);
        if (r.error) { setError(r.error); return; }
        setDstep('sent');
      }
    } catch { setError('Something went wrong. Please try again.'); } finally { setAu((a) => ({ ...a, busy: false })); }
  };
  const resendCode = async () => {
    if (au.busy) return;
    setAu((a) => ({ ...a, busy: true })); setError(''); setCode('');
    const r = await sendAccountCode(p.slug, form.email).catch(() => ({ error: 'Something went wrong. Please try again.' } as { error?: string; needed?: boolean }));
    setAu((a) => ({ ...a, busy: false }));
    if (r.error) setError(r.error);
  };
  /** "Not you?": sign out here and start the details again with an empty form. */
  const notMe = async () => {
    await clientSignOut().catch(() => undefined);
    setAcct(null); setForm((f) => ({ ...f, name: '', email: '', phone: '' })); setDstep('email'); router.refresh();
  };
  const joinWaitlist = async () => {
    if (!wl.name.trim()) { setWl({ ...wl, error: 'Add your name.' }); return; }
    if (wl.phone.replace(/\D/g, '').length < 7) { setWl({ ...wl, error: 'Add a mobile number so we can reach you.' }); return; }
    const r = await publicWaitlist(p.slug, { name: wl.name, phone: wl.phone, serviceId: mains[0]?.id ?? sel[0], staffId: who || 'any' }).catch(() => ({ error: 'Something went wrong. Please try again.' }));
    if (r.error) { setWl((w) => ({ ...w, error: r.error! })); return; }
    setWl({ open: false, done: true, name: '', phone: '', error: '' });
  };
  const confirm = async () => {
    if (busy) return;
    const e = problem('services') || problem('time') || (who ? '' : 'Choose a team member.') || detailsError();
    if (e) { setError(e); return; }
    setBusy(true); setError('');
    try {
      const wantsAccount = !acct && save;
      const r = await publicBook(p.slug, { services: sel, slot: slotKey, name: form.name, email: form.email, phone: form.phone, notes: form.notes, website: hp, password: wantsAccount ? savePw : undefined, code: wantsAccount ? codeOk?.code || undefined : undefined, marketing: mk });
      if (r.signIn) { setDstep('password'); goto('details'); setError(r.error ?? 'Sign in to book.'); return; }
      if (r.code) { setCodeOk(null); setDstep('form'); goto('details'); setError(r.error ?? 'Enter the code we emailed you.'); return; }
      if (r.error) { setError(r.error); return; }
      const note = r.account === 'created' ? 'Your Blooma account is ready. You are signed in, and it works at any salon on Blooma.' : r.account === 'saved' ? 'Saved to your account.' : r.account === 'exists' ? 'You already have an account with this email. Sign in next time to skip the details step.' : '';
      if (r.account === 'created') setAcct({ name: form.name.trim(), email: form.email.trim().toLowerCase(), phone: form.phone.trim() });
      setDone({ staffName: r.staffName || member?.name || 'The team', email: form.email.trim(), ics: r.ics, note, forms: r.forms, when: whenText, day: dayInfo(day).full, services: list.map((s) => s.name).join(' + '), total: money(totalCents), items: list.map((s) => ({ id: s.id, name: s.name, dur: s.dur, cents: s.cents })), dur: totalDur });
    } catch { setError('Something went wrong. Please try again.'); } finally { setBusy(false); }
  };
  const reset = () => { ownDay.current = false; setDone(null); setSel([]); setStaff(''); setDay(firstOpen); setSlotKey(''); setMin(null); setKind('services'); setRet(false); setQueue([]); setError(''); setSave(false); setSavePw(''); setMk(false); setForm((f) => ({ ...f, notes: '' })); setWl({ open: false, done: false, name: '', phone: '', error: '' }); };

  /* ---------- the screens ---------- */
  const wide = narrow === false;
  /** A white rounded card, as on the salon's page; picked ones turn solid black like a picked day or time. */
  const card = (on: boolean) => 'transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease),border-color var(--t-fast) var(--ease),transform var(--t-fast) var(--ease);display:flex;align-items:flex-start;gap:12px;width:100%;box-sizing:border-box;padding:' + (wide ? '18px 20px' : '16px') + ';border-radius:18px;font:inherit;text-align:left;cursor:pointer;border:1px solid ' + (on ? '#0E1116' : '#E6E8EC') + ';background:' + (on ? '#0E1116' : '#FFFFFF') + ';color:' + (on ? '#FFFFFF' : '#0E1116');
  /** Taps so far: a service picked before this page opened shows its tick at once; one the customer taps pops its tick in. */
  const tapped = useRef(false);
  const svcRow = (s: Svc, extra: boolean) => <SvcPick key={s.id} s={s} price={money(s.cents)} on={sel.includes(s.id)} extra={extra} wide={wide} pop={tapped.current} onToggle={() => { tapped.current = true; toggle(s.id); }} />;
  /** White panel for pickers whose own tiles are grey (closed days, taken times), so they still show on the grey page. */
  /** The small "Change" pill on the last step, the same on every row that has one. */
  const CHANGE = 'flex:0 0 auto;height:36px;padding:0 14px;border:1px solid #E1E4E9;border-radius:999px;background:#FFFFFF;font:inherit;font-size:13.5px;font-weight:500;color:#0E1116;cursor:pointer';
  const PANEL = 'box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:' + (wide ? 20 : 16) + 'px;display:flex;flex-direction:column;gap:14px;min-width:0';
  const team = [...(lone ? [] : [{ id: 'any', name: 'First available team member', role: 'Whoever is free first', photo: null as string | null, svc: [] as string[] }]), ...p.team.filter((t) => mains.every((x) => t.svc.includes(x.id))), ...p.team.filter((t) => !mains.every((x) => t.svc.includes(x.id)))];
  const note = (children: ReactNode, tone: 'green' | 'grey' = 'grey') => <div role="status" style={S(`box-sizing:border-box;border-radius:16px;padding:12px 16px;font-size:14px;background:${TONE[tone].bg};color:${TONE[tone].fg}`)}>{children}</div>;
  const body: ReactNode = here === 'services' ? (
    <div style={S('display:flex;flex-direction:column;gap:' + (wide ? 28 : 22) + 'px')}>
      {mineOf && <div style={S('box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:12px;border-radius:16px;padding:12px 16px;font-size:14px;background:' + TONE.grey.bg + ';color:' + TONE.grey.fg)}>
        <span style={S('min-width:0')}>Showing what {firstName(mineOf.name, 'they')} does</span>
        <button type="button" onClick={() => setMineOnly(false)} style={S('flex:0 0 auto;border:0;background:transparent;padding:0;min-height:32px;font:inherit;font-size:14px;font-weight:500;color:#0E1116;text-decoration:underline;text-underline-offset:3px;cursor:pointer')}>See all services</button>
      </div>}
      <MenuList key={mineOf ? 'mine' : 'all'} items={shownSvc} cats={shownCats} m={!wide} gutter={wide ? 0 : 20} top={wide ? 0 : 4} around={wide ? 19 : 26} open={sel} start={startCat && shownCats.includes(startCat) ? { cat: startCat, id: p.preselect || undefined } : undefined} render={(s) => svcRow(s, false)} />
    </div>
  ) : here === 'extras' ? (
    <div style={S('display:flex;flex-direction:column;gap:10px')}>
      <p style={S('margin:0 0 4px;font-size:15px;line-height:1.45;color:#5E6673')}>Optional. {wide ? 'Pick' : 'Tap'} any you would like, or Continue to skip.</p>
      {extrasOn.map((s) => svcRow(s, true))}
    </div>
  ) : here === 'team' ? (
    <div style={S('display:flex;flex-direction:column;gap:14px')}>
      {noOne && note(<>Nobody on the team does all of these in one visit. Go back and take a service off, or book them separately.</>)}
      {sel.length > 0 && !noOne && (nextAt.k !== nextKey ? <div aria-hidden="true" className="sk" style={S('height:44px;border-radius:16px')} /> : !!nextAt.v && note(<>Next available{who && who !== 'any' ? ' with ' + firstName(p.team.find((x) => x.id === who)?.name, 'them') : ''}: {nextAt.v}</>, 'green'))}
      <div role="group" aria-label="Team member" style={S('display:flex;flex-direction:column;gap:10px')}>
        {team.map((m) => {
          const off = m.id === 'any' ? noOne : !mains.every((s) => m.svc.includes(s.id)), on = (lone ? lone === m.id : staff === m.id) && !off;
          return (
            <button key={m.id} type="button" disabled={off} aria-pressed={on} onClick={() => { if (lone) return; if (m.id !== p.preStaff) setMineOnly(false); setStaff(on && m.id !== 'any' ? 'any' : m.id); setError(''); setTimeNote(''); }} className={off ? undefined : 's-card'} style={S(card(on) + ';align-items:center' + (off ? ';opacity:0.55;cursor:default' : ''))}>
              {m.id === 'any'
                ? <Avatar name="" size="lg" icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3A2BB5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6M18.5 14.8c1.6.8 2.6 2.4 3 5.2" /></svg>} />
                : <Avatar name={m.name} photo={m.photo} size="lg" />}
              <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{m.name}</span><span style={S('display:block;margin-top:2px;font-size:13px;color:' + (on ? '#C9CED6' : '#5E6673'))}>{off ? (m.id === 'any' ? 'Nobody can do all of these in one visit' : mains.length > 1 ? 'Does not offer one or more of the selected services' : 'Does not offer this service') : m.role || 'Team member'}</span></span>
              {on && <span className="tp-pop" style={S('display:flex;flex:0 0 auto')}>{TICK_ON}</span>}
            </button>
          );
        })}
      </div>
    </div>
  ) : here === 'time' ? (
    <div style={S('display:flex;flex-direction:column;gap:14px')}>
      <div style={S(PANEL)}>
      <DayStrip days={stripDays} selected={day} width={wide ? 84 : 60} paged={wide} onPick={(d) => { ownDay.current = true; setDay(d); setMin(null); setSlotKey(''); setTimeNote(''); setError(''); }} />
      </div>
      <div style={S(PANEL)}>
      {!findingDay && !hoursToday ? <div style={S('font-size:14px;color:#5E6673')}>We are closed on {dayInfo(day).weekday}s. Pick another day.</div> : <>
        {got !== slotsKey || findingDay ? (
          <div aria-busy="true" aria-label="Checking availability" style={S(`display:grid;grid-template-columns:${wide ? 'repeat(auto-fill,minmax(104px,1fr))' : 'repeat(3,minmax(0,1fr))'};gap:8px`)}>{Array.from({ length: 12 }, (_, i) => <div key={i} className="sk" style={S('height:44px;border-radius:14px')} />)}</div>
        ) : (
                  <div><TimeGrid times={grid.map((m) => ({ min: m, ok: open.has(m) }))} selected={min} cols={wide ? 'repeat(auto-fill,minmax(104px,1fr))' : 'repeat(3,minmax(0,1fr))'} onPick={(m) => { setMin(m); setSlotKey(open.get(m) ?? ''); setTimeNote(''); setError(''); }} /></div>
        )}
        {got !== slotsKey || findingDay ? null : slotErr ? <div style={S('font-size:14px;color:#B42318')}>{slotErr}</div> : !slots.length ? <div style={S('font-size:14px;color:#5E6673')}>No times left on this day. Try another day.</div> : null}
      </>}
      </div>
      {!!timeNote && note(timeNote)}
      {wl.done ? note('You are on the waitlist. We will message you if a time opens up.', 'green') : narrow !== false ? null : !wl.open ? (
        <div style={S('display:flex;flex-wrap:wrap;align-items:center;gap:10px')}><span style={S('flex:1 1 200px;font-size:14px;color:#5E6673')}>Cannot find a time that suits?</span><button className="ghost" onClick={() => setWl({ ...wl, open: true, error: '' })} style={S(OUTLINE + ';flex:0 0 auto;height:44px;padding:0 20px')}>Join the waitlist</button></div>
      ) : (
        <div style={S('display:flex;flex-direction:column;gap:12px;padding:16px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF')}>
          <div style={S('font-size:15px;font-weight:600')}>Join the waitlist</div>
          <Field label="Your name" htmlFor="wl-n"><input id="wl-n" type="text" autoComplete="name" value={wl.name} onChange={(e) => setWl({ ...wl, name: e.target.value, error: '' })} style={FIELD_IN} /></Field>
          <Field label="Mobile number" htmlFor="wl-p"><input id="wl-p" type="tel" inputMode="tel" autoComplete="tel" value={wl.phone} onChange={(e) => setWl({ ...wl, phone: phoneInput(e.target.value), error: '' })} style={FIELD_IN} /></Field>
          {!!wl.error && <FieldError>{wl.error}</FieldError>}
          <div style={S('display:flex;gap:10px')}><button onClick={joinWaitlist} style={S(BLACK + ';height:48px')}>Join waitlist</button><button className="ghost" onClick={() => setWl({ ...wl, open: false, error: '' })} style={S(OUTLINE + ';height:48px')}>Cancel</button></div>
        </div>
      )}
    </div>
  ) : here === 'details' ? (
    <div style={S('position:relative;display:flex;flex-direction:column;gap:14px')}>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={hp} onChange={(e) => setHp(e.target.value)} style={S('position:absolute;left:-9999px;width:1px;height:1px;min-height:0;padding:0;opacity:0')} />
      {acct ? (
        <div style={S(PANEL + ';flex-direction:row;align-items:center')}>
          <Avatar name={acct.name || acct.email} size="xl" />
          <div style={S('flex:1 1 auto;min-width:0')}><div style={S('font-size:19px;font-weight:600;letter-spacing:-0.02em;overflow-wrap:anywhere')}>{acct.name || acct.email}</div><div style={S('margin-top:2px;font-size:13.5px;color:#5E6673;overflow-wrap:anywhere')}>{acct.email}</div></div>
          <button type="button" onClick={notMe} style={S(CHANGE)}>Not you?</button>
        </div>
      ) : dstep === 'email' ? (
        <div key="email" className={dDir || undefined} style={S(PANEL)}>
          <p style={S('margin:0;font-size:15px;line-height:1.45;color:#5E6673')}>Start with your email. If you have a Blooma account, you can sign in and we fill in the rest.</p>
          <Field label="Email" htmlFor="bk-email"><input id="bk-email" type="email" inputMode="email" autoComplete="email" autoFocus={wide} value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') void detailsNext(); }} placeholder="you@example.com" style={FIELD_IN} /></Field>
        </div>
      ) : dstep === 'password' || dstep === 'reset' || dstep === 'sent' ? (
        <div key={dstep} className={dDir || undefined} style={S(PANEL)}>
          <div>
            <div style={S('font-size:17px;font-weight:600;letter-spacing:-0.01em')}>{dstep === 'password' ? 'Welcome back' : dstep === 'reset' ? 'Reset your password' : 'Check your email'}</div>
            <p style={S('margin:4px 0 0;font-size:14.5px;line-height:1.45;color:#5E6673;overflow-wrap:anywhere')}>{dstep === 'password' ? 'You have a Blooma account with this email. Sign in to book with your saved details.' : dstep === 'reset' ? 'We will email you a link to choose a new password. Your booking stays as it is.' : `If ${form.email.trim()} has a Blooma account, a reset link is on its way. Choose a new password from the email, then come back here and sign in.`}</p>
          </div>
          <div style={S('display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:#F4F5F7')}>
            <span style={S('flex:1 1 auto;min-width:0;font-size:15px;font-weight:500;overflow-wrap:anywhere')}>{form.email.trim()}</span>
            <button type="button" onClick={() => setDstep('email')} style={S(CHANGE)}>Change</button>
          </div>
          {dstep === 'password' && <div style={S('display:flex;flex-direction:column')}>
            <Field label="Password" htmlFor="bk-signin-pw"><PasswordInput bare ink id="bk-signin-pw" value={au.pw} onChange={(v) => { setAu({ ...au, pw: v }); setError(''); }} show={au.show} onToggle={() => setAu({ ...au, show: !au.show })} placeholder="Your password" autoComplete="current-password" onEnter={() => void detailsNext()} /></Field>
            <button type="button" onClick={() => setDstep('reset')} style={S('align-self:flex-end;margin-bottom:-8px;border:0;background:transparent;padding:0;min-height:44px;color:#0E1116;font:inherit;font-size:14px;font-weight:500;text-decoration:underline;text-underline-offset:3px;cursor:pointer')}>Forgot password?</button>
          </div>}
        </div>
      ) : dstep === 'code' ? (
        <div key="code" className={dDir || undefined} style={S(PANEL)}>
          <div>
            <div style={S('font-size:17px;font-weight:600;letter-spacing:-0.01em')}>Check your email</div>
            <p style={S('margin:4px 0 0;font-size:14.5px;line-height:1.45;color:#5E6673;overflow-wrap:anywhere')}>{p.name} or another salon on Blooma already has bookings under {form.email.trim()}. To make your account, enter the 6 digit code we just emailed there.</p>
          </div>
          <Field label="Code" htmlFor="bk-code"><input id="bk-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus={wide} value={code} onChange={(e) => { setCode(e.target.value.replace(/[^\d ]/g, '')); setError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') void detailsNext(); }} placeholder="123456" style={{ ...FIELD_IN, letterSpacing: '0.2em', fontVariantNumeric: 'tabular-nums' }} /></Field>
          <div style={S('display:flex;flex-wrap:wrap;gap:4px 16px')}>
            <button type="button" onClick={() => void resendCode()} disabled={au.busy} style={S('border:0;background:transparent;padding:0;min-height:44px;color:#0E1116;font:inherit;font-size:14px;font-weight:500;text-decoration:underline;text-underline-offset:3px;cursor:pointer')}>Send a new code</button>
            <button type="button" onClick={() => { setSave(false); setSavePw(''); setDstep('form'); }} style={S('border:0;background:transparent;padding:0;min-height:44px;color:#0E1116;font:inherit;font-size:14px;font-weight:500;text-decoration:underline;text-underline-offset:3px;cursor:pointer')}>Book without an account</button>
          </div>
        </div>
      ) : (
        <div key="form" className={dDir || undefined} style={S(PANEL)}>
          <div style={S('display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:#F4F5F7')}>
            <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:12.5px;color:#5E6673')}>Email</span><span style={S('display:block;font-size:15px;font-weight:500;overflow-wrap:anywhere')}>{form.email.trim()}</span></span>
            <button type="button" onClick={() => setDstep('email')} style={S(CHANGE)}>Change</button>
          </div>
          <Field label="Full name" htmlFor="bk-name"><input id="bk-name" type="text" autoComplete="name" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError(''); }} placeholder="Your name" style={FIELD_IN} /></Field>
          <Field label="Phone" htmlFor="bk-phone"><input id="bk-phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => { setForm({ ...form, phone: phoneInput(e.target.value) }); setError(''); }} placeholder="Required" style={FIELD_IN} /></Field>
        </div>
      )}
      {(acct || dstep === 'form') && (<>
        {acct && !acct.phone && <div style={S(PANEL)}><Field label="Phone" htmlFor="bk-phone"><input id="bk-phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => { setForm({ ...form, phone: phoneInput(e.target.value) }); setError(''); }} placeholder="Required" style={FIELD_IN} /></Field></div>}
        <Field label="Notes for the salon" htmlFor="bk-notes"><textarea id="bk-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional" rows={3} style={{ ...FIELD_IN, resize: 'none' }} /></Field>
        <div style={S('display:flex;flex-direction:column;border:1px solid #E6E8EC;border-radius:16px;padding:0 16px;background:#FFFFFF')}>
          <SwitchRow id="bk-mk" title="Send me offers and news" sub={`An occasional email from ${p.name}. You can unsubscribe at any time.`} on={mk} green toggle={() => { setMk(!mk); setError(''); }} last={acct ? true : false} />
          {!acct && <>
            <SwitchRow id="bk-save" title="Create a Blooma account" sub="Skip this step next time, here and at any salon on Blooma." on={save} green toggle={() => { setSave(!save); setError(''); }} last />
            <Collapse open={save}><div ref={pwRef} style={S('padding:14px 0 16px;border-top:1px solid #EEF0F3')}><Field label="Choose a password" htmlFor="bk-pw"><PasswordInput bare ink id="bk-pw" value={savePw} onChange={(v) => { setSavePw(v); setError(''); }} show={showPw} onToggle={() => setShowPw(!showPw)} placeholder="At least 8 characters" autoComplete="new-password" /></Field></div></Collapse>
          </>}
        </div>
        {!p.autoConfirm && <p style={S('margin:0;font-size:13px;color:#5E6673')}>{p.emailOn ? 'The salon will confirm your request by email.' : 'The salon will confirm your request.'}</p>}
      </>)}
    </div>
  ) : (
    <div style={S('display:flex;flex-direction:column;gap:14px')}>
      <div style={S('display:flex;align-items:center;gap:14px;padding:16px;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px')}>
        <Avatar name={(form.name || acct?.name || '?').trim()} size="xl" />
        <div style={S('min-width:0;flex:1 1 auto')}><div style={S('font-size:19px;font-weight:600;letter-spacing:-0.02em;overflow-wrap:anywhere')}>{form.name.trim() || acct?.name}</div><div style={S('margin-top:2px;font-size:13.5px;color:#5E6673;overflow-wrap:anywhere')}>{form.email.trim()}</div></div>
        <button onClick={() => jump('details')} style={S(CHANGE)}>Change</button>
      </div>
      <DetailRows go={(n) => jump(n === 0 ? 'time' : 'team')} rows={[
        { icon: ICONS.day, text: dayInfo(day).full, step: 0 },
        { icon: ICONS.time, text: whenText, step: 0 },
        { icon: ICONS.person, text: member ? member.name : 'First available team member', step: 1 },
      ]} />
      <div style={S('display:flex;flex-direction:column;gap:10px;padding:16px;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px')}>
        <div style={S('display:flex;align-items:center;justify-content:space-between')}><h3 style={S('margin:0;font-size:16px;font-weight:600;letter-spacing:-0.01em')}>Services</h3><button onClick={() => jump('services')} style={S(CHANGE)}>Change</button></div>
        {list.map((v) => (
          <div key={v.id} style={S('display:flex;align-items:center;gap:12px')}>
            <span style={S('flex:0 0 4px;align-self:stretch;border-radius:999px;background:#B9AEFB')} />
            <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{v.name}</span><span style={S('display:block;font-size:13px;color:#5E6673')}>{duration(v.dur)}</span></span>
            <span style={S('flex:0 0 auto;font-size:14.5px;font-weight:500')}>{money(v.cents)}</span>
          </div>
        ))}
        {/* On a computer the total sits once, beside Confirm in the Your booking card. */}
        {!wide && <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-top:10px;border-top:1px solid #EEF0F3')}><span style={S('color:#5E6673')}>Total, pay at the salon</span><span style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{money(totalCents)}</span></div>}
      </div>
    </div>
  );

  // Continue stays grey until this step's choice is made, the same on every step that needs one.
  const noneChosen = (here === 'services' && sel.length === 0) || (here === 'team' && (!who || noOne)) || (here === 'time' && !slotKey);
  const dLabel = au.busy ? (dstep === 'password' ? 'Signing in…' : 'Please wait…') : dstep === 'password' ? 'Sign in' : dstep === 'reset' ? 'Send reset link' : dstep === 'sent' ? 'Back to sign in' : 'Continue';
  const primaryLabel = here === 'summary' ? (busy ? (p.autoConfirm ? 'Booking…' : 'Sending…') : p.autoConfirm ? 'Confirm booking' : 'Request booking') : here === 'details' && !acct ? dLabel : 'Continue';
  const primary = () => (here === 'summary' ? confirm() : forward());
  const barOpen = sel.length > 0 && here !== 'summary';
  const summaryLine = <SummaryBar open={barOpen} count={sel.length} dur={totalDur} cents={totalCents} money={money} />;
  const titles = kinds.map((k) => TITLES[k]);

  /* ---------- the finished booking ---------- */
  const calLinks = (() => {
    if (!done || min === null) return null;
    const ymd = day.replace(/-/g, '');
    const hm = (m: number) => String(Math.floor(m / 60)).padStart(2, '0') + String(m % 60).padStart(2, '0');
    const title = list.map((x) => x.name).join(' + ') + ' at ' + p.name;
    const details = 'Booked with ' + done.staffName + '. Total ' + done.total + ', pay at the salon.';
    const e = encodeURIComponent;
    return {
      google: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + e(title) + '&dates=' + ymd + 'T' + hm(min) + '00/' + ymd + 'T' + hm(min + totalDur) + '00&ctz=' + e(p.tz) + '&details=' + e(details) + '&location=' + e(p.address),
      outlook: 'https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=' + e(title) + '&startdt=' + day + 'T' + hm(min).slice(0, 2) + ':' + hm(min).slice(2) + ':00&enddt=' + day + 'T' + hm(min + totalDur).slice(0, 2) + ':' + hm(min + totalDur).slice(2) + ':00&body=' + e(details) + '&location=' + e(p.address),
    };
  })();
  // The finished screen, in the same frame as the steps: the title and its line, any note, the appointment, the services and the calendar.
  const doneTitle = done ? (p.autoConfirm ? `You are booked, ${firstName(form.name, 'there')}` : 'Request sent') : '';
  const doneSub = done ? (p.autoConfirm ? (p.emailOn ? `We have emailed the details to ${done.email}.` : 'Your booking is confirmed. Keep these details handy.') : (p.emailOn ? `We will email ${done.email} once the salon confirms.` : 'The salon will confirm your request soon.')) : '';
  const doneBody = done && (<>
    {!!done.note && <div role="status" style={S('padding:14px 16px;border-radius:16px;background:#0E1116;color:#FFFFFF;font-size:14.5px;font-weight:500')}>{done.note}</div>}
    {done.forms && (
      <div role="status" style={S(`display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:20px;background:${TONE.purple.bg};color:${TONE.purple.fg}`)}>
        <div style={S('font-size:16px;font-weight:600')}>{done.forms.ask ? 'One more thing before your visit' : 'Forms for your visit'}</div>
        <p style={S('margin:0;font-size:14.5px;line-height:1.45;overflow-wrap:anywhere')}>{done.forms.ask ? `Please complete ${done.forms.names.join(' and ')} now. It takes about two minutes.` : `Please complete ${done.forms.names.join(' and ')} before your visit.${p.emailOn ? ' We have also emailed you the link.' : ''}`}</p>
        <a href={done.forms.url} style={S(BLACK + ';flex:0 0 auto;align-self:flex-start;padding:0 24px')}>Complete your form</a>
      </div>
    )}
    <DetailRows go={() => {}} rows={[{ icon: ICONS.day, text: done.day }, { icon: ICONS.time, text: done.when }, { icon: ICONS.person, text: done.staffName }]} />
    <div style={S('display:flex;flex-direction:column;gap:10px;padding:16px;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px')}>
      <h3 style={S('margin:0;font-size:16px;font-weight:600;letter-spacing:-0.01em')}>Services</h3>
      {done.items.map((v) => (
        <div key={v.id} style={S('display:flex;align-items:center;gap:12px')}>
          <span style={S('flex:0 0 4px;align-self:stretch;border-radius:999px;background:#B9AEFB')} />
          <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{v.name}</span><span style={S('display:block;font-size:13px;color:#5E6673')}>{duration(v.dur)}</span></span>
          <span style={S('flex:0 0 auto;font-size:14.5px;font-weight:500')}>{money(v.cents)}</span>
        </div>
      ))}
      {/* On a computer the total sits once, in the Your booking card. */}
      {!wide && <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-top:10px;border-top:1px solid #EEF0F3')}><span style={S('color:#5E6673')}>Total, pay at the salon</span><span style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{done.total}</span></div>}
    </div>
    {calLinks && <div role="group" aria-label="Add to calendar" style={S('display:flex;flex-direction:column;gap:12px;padding:16px;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px')}>
      <h3 style={S('margin:0;font-size:16px;font-weight:600;letter-spacing:-0.01em')}>Add to your calendar</h3>
      <div style={S('display:flex;flex-wrap:wrap;gap:8px')}>
        {done.ics && <a href={done.ics} download="appointment.ics" className="ghost" style={S(OUTLINE + ';flex:1 1 110px;height:44px;font-size:14px')}>Apple or file</a>}
        <a href={calLinks.google} target="_blank" rel="noopener noreferrer" className="ghost" style={S(OUTLINE + ';flex:1 1 110px;height:44px;font-size:14px')}>Google</a>
        <a href={calLinks.outlook} target="_blank" rel="noopener noreferrer" className="ghost" style={S(OUTLINE + ';flex:1 1 110px;height:44px;font-size:14px')}>Outlook</a>
      </div>
    </div>}
  </>);
  /** Book again and Back to the salon: side by side in a phone's bottom bar, one above the other in the computer's card. */
  const doneButtons = (stack: boolean) => {
    const fit = stack ? ';flex:0 0 auto;width:100%' : ';flex:1 1 140px';
    return (<>
      <button onClick={reset} style={S(BLACK + fit)}>Book again</button>
      <button type="button" onClick={home} className="ghost" style={S(OUTLINE + fit)}>Back to {p.name}</button>
    </>);
  };

  if (narrow === null) return <BookSkeleton slide={false} picked={sel.length > 0} steps={kinds.length} panel={panelFor(!!p.preselect, !!p.preStaff)} />;
  const fontCss = "font-family:var(--font-geist-sans),system-ui,sans-serif;font-size:14px;line-height:1.4;color:#0E1116";

  /* ---------- a phone: one full-screen step at a time ---------- */
  if (!wide) {
    if (done) return (
      <div className="cal-root bk-root" style={S(`height:100dvh;box-sizing:border-box;background:#F4F5F7;padding:20px 20px 40px;display:flex;flex-direction:column;overflow:hidden;${fontCss}`)}>
        <div style={S('display:flex;flex-direction:column;flex:1 1 auto;min-height:0;margin:0 -20px -40px')}>
          <div className="fe-t" style={S('flex:0 0 auto;padding:0 20px 14px')}>
            <div style={S('display:flex;align-items:center;gap:12px;min-height:44px')}>
              <div style={S('flex:1 1 auto;min-width:0;font-size:13px;color:#5E6673')}>{p.autoConfirm ? 'Booked' : 'Request sent'}</div>
              <button onClick={home} aria-label="Close" style={S(RING)}>{CLOSE}</button>
            </div>
            <div aria-hidden="true" style={S('display:flex;gap:6px;margin-top:12px')}>{titles.map((x) => <span key={x} style={S('flex:1 1 0;height:4px;border-radius:999px;background:#0E1116')} />)}</div>
            <div className="bk-slide-f" style={S('margin:16px 0 0')}>
              <h1 style={S('margin:0;font-size:26px;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>{doneTitle}</h1>
              <p style={S('margin:6px 0 0;color:#5E6673;font-size:15px;line-height:1.45;overflow-wrap:anywhere')}>{doneSub}</p>
            </div>
          </div>
          <div className="step-body bk-slide-f" style={S('flex:1 1 0;min-height:0;overflow-y:auto;overflow-anchor:none;padding:4px 20px 16px;display:flex;flex-direction:column;gap:14px')}>{doneBody}</div>
          <div className="fe-b" style={S('flex:0 0 auto;padding:14px 20px 28px;background:#FFFFFF;border-top:1px solid #EEF0F3;display:flex;flex-wrap:wrap;gap:10px')}>{doneButtons(false)}</div>
        </div>
      </div>
    );
    const wlEl = (
      <div className="cal-root bk-root" style={S(`height:100dvh;box-sizing:border-box;background:#F4F5F7;padding:20px 20px 40px;display:flex;flex-direction:column;overflow:hidden;${fontCss}`)}>
        <StepShell plain step={0} titles={['Join the waitlist']} onBack={() => setWlPage(false)} onClose={() => setWlPage(false)} error={wl.error}
          actions={wl.done ? [{ label: 'Back to times', onClick: () => setWlPage(false) }] : [{ label: 'Join waitlist', onClick: joinWaitlist }]}>
          {wl.done ? note('You are on the waitlist. We will message you if a time opens up.', 'green') : <>
            <p style={S('margin:0;font-size:15px;line-height:1.45;color:#5E6673')}>Cannot find a time that suits? Leave your details and we will message you if one opens up.</p>
            <p style={S('margin:0;font-size:14px;color:#0E1116')}><strong style={S('font-weight:600')}>Waiting for:</strong> {mains[0]?.name ?? 'your service'}{member ? ' with ' + member.name : ', any team member'}. Any day or time that opens up.</p>
            <Field label="Your name" htmlFor="wl-n"><input id="wl-n" type="text" autoComplete="name" value={wl.name} onChange={(e) => setWl({ ...wl, name: e.target.value, error: '' })} style={FIELD_IN} /></Field>
            <Field label="Mobile number" htmlFor="wl-p"><input id="wl-p" type="tel" inputMode="tel" autoComplete="tel" value={wl.phone} onChange={(e) => setWl({ ...wl, phone: phoneInput(e.target.value), error: '' })} style={FIELD_IN} /></Field>
          </>}
        </StepShell>
      </div>
    );
    const waitBtn = here === 'time' && !wl.done ? <button type="button" onClick={() => { setWl((w) => ({ ...w, error: '' })); setWlPage(true); }} aria-label="Join the waitlist" style={S(RING)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0E1116" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg></button> : undefined;
    return (<>
      <div className="cal-root bk-root" style={S(`height:100dvh;box-sizing:border-box;background:#F4F5F7;padding:20px 20px 40px;display:flex;flex-direction:column;overflow:hidden;${fontCss}`)}>
        <StepShell topOnStep keepFirst step={stepNo} titles={titles} headerExtra={waitBtn} onBack={back} onClose={home} error={error} summary={summaryLine}
          actions={here === 'summary' ? [] : [{ label: primaryLabel, onClick: primary, disabled: noneChosen, grey: noneChosen }]}
          bar={here === 'summary' ? <button type="button" onClick={primary} disabled={busy} style={S(BLACK + ';width:100%;flex:0 0 auto' + dim(busy))}>{primaryLabel}</button> : undefined}>
          {body}
        </StepShell>
      </div>
      <Overlay open={wlPage}>{wlEl}</Overlay>
    </>);
  }

  /* ---------- a computer: a page ---------- */
  const t = p.hours[dayInfo(p.today).wd];
  const openNow = !!t && p.nowMin >= toMin(t.from) && p.nowMin < toMin(t.to);
  const area = areaOf(p.address);
  return (
    <div className="cal-root bk-root" style={S(`min-height:100dvh;background:#F4F5F7;${fontCss}`)}>
      <div style={S('max-width:1100px;margin:0 auto;box-sizing:border-box;padding:32px 32px 64px;display:flex;flex-direction:column;gap:28px')}>
        <header style={S('display:flex;align-items:center;justify-content:space-between;gap:16px')}>
          <div style={S('display:flex;align-items:center;gap:14px;min-width:0')}>
            <button type="button" className="ghost" onClick={back} aria-label={done || stepNo === 0 ? `Back to ${p.name}` : 'Back to previous step'} style={S(RING)}>{BACK}</button>
            <div style={S('min-width:0')}>
              <Link href={'/b/' + p.slug} style={S('display:block;font-size:24px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;color:#0E1116;text-decoration:none;overflow-wrap:anywhere')}>{p.name}</Link>
              {!!area && <div style={S('margin-top:3px;font-size:14px;color:#5E6673;overflow-wrap:anywhere')}>{area}</div>}
            </div>
          </div>
          <div style={S('flex:0 0 auto;display:flex;align-items:center;gap:10px')}>
            <OpenPill open={openNow} title={openNow ? 'Open today until ' + clockStr(t!.to) : 'Closed now'} />
            {!!acct && <AcctChip slug={p.slug} name={acct.name || acct.email} />}
          </div>
        </header>
        {done ? (<>
          <nav aria-label="Booking steps" style={S('display:flex;flex-direction:column;gap:10px')}>
            <div aria-hidden="true" style={S('display:flex;gap:6px')}>{titles.map((x) => <span key={x} style={S('flex:1 1 0;height:4px;border-radius:999px;background:#0E1116')} />)}</div>
            <div style={S('font-size:13px;color:#5E6673')}>{p.autoConfirm ? 'Booked' : 'Request sent'}</div>
          </nav>
          <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px')}>
            <div key="done" className="bk-scroll enter" style={S('flex:999 1 400px;min-width:0;display:flex;flex-direction:column;gap:20px')}>
              <div>
                <h1 style={S('margin:0;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>{doneTitle}</h1>
                <p style={S('margin:6px 0 0;color:#5E6673;font-size:15px;line-height:1.45;overflow-wrap:anywhere')}>{doneSub}</p>
              </div>
              <div style={S('display:flex;flex-direction:column;gap:14px')}>{doneBody}</div>
            </div>
            <aside key="done-card" className="enter" aria-label="Your booking" style={S('flex:1 1 320px;max-width:380px;min-width:0;position:sticky;top:24px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:18px')}>
              <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Your booking</h2>
              <dl style={S('margin:0;display:flex;flex-direction:column')}>
                <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:14px 0;border-top:1px solid #EEF0F3')}><dt style={S('color:#5E6673')}>{`Total, ${duration(done.dur)}, pay at the salon`}</dt><dd style={S('margin:0;font-size:22px;font-weight:600;letter-spacing:-0.02em')}>{done.total}</dd></div>
              </dl>
              <div style={S('display:flex;flex-direction:column;gap:10px')}>{doneButtons(true)}</div>
            </aside>
          </div>
        </>) : (<>
          <nav aria-label="Booking steps" style={S('display:flex;flex-direction:column;gap:10px')}>
            <div aria-hidden="true" style={S('display:flex;gap:6px')}>{titles.map((x, i) => <span key={x} style={S('flex:1 1 0;height:4px;border-radius:999px;background:' + (i <= stepNo ? '#0E1116' : '#E6E8EC'))} />)}</div>
            <div style={S('font-size:13px;color:#5E6673')}>Step {stepNo + 1} of {titles.length}</div>
          </nav>
          <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px')}>
            <div key={here} className={fadeStep.current ? 'bk-scroll enter' : 'bk-scroll'} style={S('flex:999 1 400px;min-width:0;display:flex;flex-direction:column;gap:20px')}>
              <h1 style={S('margin:0;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>{TITLES[here]}</h1>
              <div>{body}</div>
            </div>
            <aside aria-label="Your booking" style={S('flex:1 1 320px;max-width:380px;min-width:0;position:sticky;top:24px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:18px')}>
              <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Your booking</h2>
              {/* On the last step the left side already lists everything, so this card keeps only the total and the button. */}
              {here === 'summary' ? null : list.length === 0 ? <p style={S('margin:0;color:#5E6673;font-size:14px')}>No services yet. Add one from the list.</p> : (
                <ul style={S('margin:0;padding:0;list-style:none;display:flex;flex-direction:column')}>
                  {list.map((l) => (
                    <li key={l.id} style={S('display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #EEF0F3')}>
                      <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:14.5px;font-weight:600;overflow-wrap:anywhere')}>{l.name}</span><span style={S('display:block;font-size:13px;color:#5E6673')}>{duration(l.dur)}</span></span>
                      <span style={S('flex:0 0 auto;font-size:14.5px;font-weight:600')}>{money(l.cents)}</span>
                      {here === 'services' && <button className="ghost" onClick={() => toggle(l.id)} aria-label={'Remove ' + l.name} style={S('flex:0 0 44px;width:44px;height:44px;padding:0;border:0;border-radius:999px;background:transparent;display:flex;align-items:center;justify-content:center')}><Icon name="close" color="#5E6673" /></button>}
                    </li>
                  ))}
                </ul>
              )}
              {/* Straight under the list, so the line above With is spaced like the lines between services. */}
              <dl style={S('margin:' + (here !== 'summary' && list.length ? '-18px' : '0') + ' 0 0;display:flex;flex-direction:column')}>
                {here !== 'summary' && !!who && sel.length > 0 && <div style={S('display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid #EEF0F3')}><dt style={S('color:#5E6673')}>With</dt><dd style={S('margin:0;font-weight:500;text-align:right;overflow-wrap:anywhere')}>{member ? member.name : 'Any team member'}</dd></div>}
                {here !== 'summary' && min !== null && <div style={S('display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid #EEF0F3')}><dt style={S('color:#5E6673')}>When</dt><dd style={S('margin:0;font-weight:500;text-align:right')}>{whenFull(min)}</dd></div>}
                <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:14px 0;border-top:1px solid #EEF0F3')}><dt style={S('color:#5E6673')}>{here === 'summary' ? `Total, ${duration(totalDur)}, pay at the salon` : `Total, ${duration(totalDur)}`}</dt><dd style={S('margin:0;font-size:22px;font-weight:600;letter-spacing:-0.02em')}>{money(totalCents)}</dd></div>
              </dl>
              {/* Next to the button it belongs to, so a problem is seen the moment Continue is pressed. */}
              {!!error && <FieldError>{error}</FieldError>}
              <button onClick={primary} disabled={busy || noneChosen || au.busy} style={S(BLACK + ';flex:0 0 auto;width:100%' + (noneChosen ? ';background:#E6E8EC;color:#8A93A0;cursor:default' : dim(busy)))}>{primaryLabel}</button>
            </aside>
          </div>
        </>)}
      </div>
    </div>
  );
}
