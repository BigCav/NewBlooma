'use client';

// Shared calendar state and handlers. Desktop and mobile layouts both render from this one hook.
import { NO_DISC, discountCents, type DiscPick } from '../sales/shared';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useTerminal } from '../sales/useTerminal';
import { TONE_LIST, addDaysYmd, dayInfo, fmtMin, weekStartOf, type CalBlock, type CalBooking, type CalHours, type CalService, type CalSettings, type CalStaff, BLOCK_KINDS, serviceRules } from '@/lib/cal';
import { busyParts, firstFree, gapsOf, handsOn, hit, startTimes, waitsOf, type Gap } from '@/lib/gaps';
import { delayStaffDay, noShowBooking, messageBookingClient, addWalkIn, approveBooking, cancelBooking, checkInBooking, checkoutBooking, createBlock, dayAvailability, deleteBlock, editBooking, rebookBooking, rescheduleBooking, walkinPlan, createNewAppointment, startCardForSale, payNowBooking, searchBookings, loadSeries, type SearchHit, type SeriesDate } from './actions';

import { STEP, kindOf, note, noteTone, spanText, type Avail, type CalBk, type Props } from './calUi';
import { refundSale } from '../sales/actions';
import { dollars } from '@/lib/format';
import { duration, plural, refDigits } from '@/lib/display';
import { bookingStatus } from '@/lib/status';
import { firstName } from '@/lib/people';
import { newsJustShown } from '@/components/toast';
import { settlePending, withPending, type Pending } from '@/lib/live';
export function useCalendar(props: Props) {
  const { day, today, view, tz, team, blocks, hours, services, offers, cfg } = props;
  const router = useRouter();
  const minsNow = () => { const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()); return Number(p.find((x) => x.type === 'hour')!.value) * 60 + Number(p.find((x) => x.type === 'minute')!.value); };
  const [now, setNow] = useState(props.nowMin);
  useEffect(() => { setNow(minsNow()); const t = setInterval(() => setNow(minsNow()), 30000); return () => clearInterval(t); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [busy, startT] = useTransition();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'view' | 'new' | 'checkout' | 'edit' | 'blockview' | 'block' | 'late' | 'walkin' | 'resched' | 'repeat' | 'message' | 'refund'>('view');
  const [selId, setSelId] = useState<string | null>(null);
  const [blockId, setBlockId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [wkOpen, setWkOpen] = useState<Record<string, boolean>>({});
  const [bf, setBf] = useState<{ s: string; kind: string; day: string; dur: number; start: number | null }>({ s: '', kind: 'lunch', day: today, dur: 60, start: null });
  const [rs, setRs] = useState<{ day: string; time: number | null; rebook: boolean }>({ day: today, time: null, rebook: false });
  const [wi, setWi] = useState<{ name: string; clientId: string | null; svc: string | null; pro: string; cat: string }>({ name: '', clientId: null, svc: null, pro: 'any', cat: '' });
  const [co, setCo] = useState<{ method: string; tip: number; code: string; disc: DiscPick; svc: string[] | null; prods: Record<string, number>; pkgs: string[] }>({ method: 'card', tip: 0, code: '', disc: NO_DISC, svc: null, prods: {}, pkgs: [] });
  const [ed, setEd] = useState<{ ids: string[]; start: number | null }>({ ids: [], start: null });
  const [avail, setAvail] = useState<Avail>(null);
  const [plan, setPlan] = useState<Awaited<ReturnType<typeof walkinPlan>> | null>(null);

  // A status that was just clicked shows at once, and stays until the page's own copy says the same.
  const [over, setOver] = useState<Record<string, Pending<string>>>({});
  const clicks = useRef(0);
  const bookings = withPending(props.bookings, over);
  useEffect(() => { setOver((o) => settlePending(props.bookings, o)); }, [props.bookings, over]);

  const staffName = (id: string) => team.find((t) => t.id === id)?.name ?? '';
  const closedDays = props.closed ?? {};
  const hrsOf = (ymd: string) => { const h = hours[dayInfo(ymd).wd]; return ymd in closedDays ? { ...h, open: false } : h; };
  const closedWhy = (ymd: string) => closedDays[ymd];
  const [cancelAsk, setCancelAsk] = useState(false);
  const [confirmRefund, setConfirmRefund] = useState(false);
  useEffect(() => { setCancelAsk(false); setConfirmRefund(false); }, [selId, mode]);
  const go = (d: string, v: 'day' | 'week' = view) => { setNotice(''); setOpen(false); setMode('view'); startT(() => router.push(`/calendar?d=${d}&v=${v}`)); };
  const refresh = () => router.refresh();

  const cur = bookings.find((b) => b.id === selId) ?? null;
  const bvB = blocks.find((b) => b.id === blockId) ?? null;
  const dayB = bookings.filter((b) => b.dayYmd === day);
  const sq = query.trim().toLowerCase();

  /* ---------- availability for block / reschedule ---------- */
  const availKey = mode === 'block' ? `${bf.day}|${bf.s}` : mode === 'resched' && cur ? `${rs.day}|${cur.staffId}` : '';
  useEffect(() => {
    if (!availKey) return;
    const [d, s] = availKey.split('|');
    if (!s) { setAvail(null); return; }
    let live = true;
    dayAvailability(d, s, mode === 'resched' && cur && !rs.rebook ? cur.id : undefined).then((r) => { if (live) setAvail({ key: availKey, ...r }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availKey]);
  const av = avail && avail.key === availKey ? avail : null;
  const reason = (d: string, t: number, dur: number, gaps: Gap[] = []) => {
    if (!av) return 'loading';
    if (!av.open) return 'closed';
    if (d === today && t < now) return 'past';
    if (t < av.from || t + dur > av.to) return 'late';
    if (hit(busyParts(t, t + dur, gaps), av.busy)) return 'busy';
    return '';
  };
  const slotsFor = av && av.open ? startTimes(av.from, av.to, av.waits, STEP) : [];
  const days14 = Array.from({ length: 14 }, (_, i) => { const d = addDaysYmd(today, i); const info = dayInfo(d); return { ...info, closed: !hrsOf(d)?.open }; });

  /* ---------- walk-in plan ---------- */
  useEffect(() => {
    if (mode !== 'walkin' || !wi.svc) { setPlan(null); return; }
    let live = true;
    walkinPlan(wi.svc, wi.pro).then((r) => { if (live) setPlan(r); });
    return () => { live = false; };
  }, [mode, wi.svc, wi.pro]);

  /* ---------- view-models ---------- */
  const vm = (b: CalBk) => {
    const k = kindOf(b.status), status = bookingStatus(b.status), tone = TONE_LIST[b.tone % 4];
    const time = spanText(b.start, b.end);
    const f = firstName(staffName(b.staffId), '');
    const waits = waitsOf(b.start, b.gaps);
    return {
      /** When it is processing ("10:45am to 11:15am"), if it has a wait in it. */
      wait: waits.map((w) => spanText(w.s, w.e)).join(' and '),
      b, k, tone, time, f,
      line: b.services + ' with ' + f + ', ' + (k === 'live' ? 'until ' + fmtMin(b.end) : time),
      sub: b.services + ' with ' + f, priceText: dollars(b.priceCents),
      label: b.client + ', ' + b.services + ', ' + time + (waits.length ? ', processing ' + waits.map((w) => spanText(w.s, w.e)).join(' and ') : ''),
      // One label and one colour per status, from lib/status: the card and the sheet say the same thing.
      status,
      primaryLabel: k === 'live' ? 'Start checkout' : k === 'confirmed' ? 'Check in' : k === 'pending' ? 'Approve' : b.saleId ? 'View sale' : 'Done',
      secondaryLabel: k === 'done' ? 'Book again' : 'Reschedule',
      canEdit: k !== 'done',
      style: 'flex:1 1 0;min-width:0;min-height:64px;box-sizing:border-box;padding:10px 16px;border:0;border-radius:16px;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;background:' + tone.bg + ';color:' + tone.fg,
    };
  };
  const act = (fn: () => Promise<{ error?: string; note?: string; ok?: true } | void>, ok: string, done?: () => void) => startT(async () => {
    setError(''); const r = await fn();
    if (r && r.error) { setError(r.error); return; }
    setNotice((r && r.note) || ok); done?.(); refresh();
  });
  /** A status change: on screen straight away, saved behind it, and put back with the reason if it could not be saved. Payments never go this way. */
  const changeStatus = (b: { id: string }, to: CalBooking['status'], save: () => Promise<{ error?: string; note?: string } | void>, ok: string, done?: () => void) => {
    const seq = ++clicks.current;
    const mine = (f: (p: Pending<string>) => Pending<string> | null) => setOver((o) => { if (o[b.id]?.seq !== seq) return o; const { [b.id]: p, ...rest } = o, n = f(p); return n ? { ...rest, [b.id]: n } : rest; });
    setError(''); setNotice(''); setOver((o) => ({ ...o, [b.id]: { to, saved: false, seq } })); done?.();
    save().catch(() => ({ error: 'That was not saved. Check your connection and try again.', note: undefined })).then((r) => {
      if (r && r.error) { mine(() => null); setError(r.error); return; }
      mine((p) => ({ ...p, saved: true })); setNotice((r && r.note) || ok);
      setTimeout(() => mine(() => null), 8000);
    });
  };
  const started = (b: { dayYmd: string; start: number }) => b.dayYmd < today || (b.dayYmd === today && b.start <= now);
  const markNoShow = (b: { id: string; client: string }) => changeStatus(b, 'no_show', () => noShowBooking(b.id), firstName(b.client, '') + ' marked as a no-show', () => { setOpen(false); setMode('view'); });
  const [msg, setMsg] = useState('');
  const startMessage = () => { setMsg(''); setMode('message'); setError(''); setNotice(''); };
  const sendMessage = () => { if (!cur) return; if (!msg.trim()) { setError('Write a message first.'); return; } act(() => messageBookingClient(cur.id, msg), 'Message sent', () => { setMode('view'); setMsg(''); }); };
  const openBooking = (id: string) => { setSelId(id); setOpen(true); setMode('view'); setError(''); setNotice(''); };
  const openBlock = (id: string) => { setBlockId(id); setOpen(true); setMode('blockview'); setError(''); setNotice(''); };
  const startCheckout = (id: string) => { setSelId(id); setOpen(true); setMode('checkout'); setCo({ method: 'card', tip: cfg.askTip ? cfg.tipDefault : 0, code: '', disc: NO_DISC, svc: null, prods: {}, pkgs: [] }); setError(''); setNotice(''); };
  const primary = (b: CalBk) => {
    const k = kindOf(b.status);
    if (k === 'confirmed') { if (b.dayYmd > today) { setError('You can check someone in on the day of their appointment.'); return; } changeStatus(b, 'checked_in', () => checkInBooking(b.id), firstName(b.client, '') + ' checked in'); }
    else if (k === 'pending') changeStatus(b, 'confirmed', () => approveBooking(b.id), firstName(b.client, '') + ' approved');
    else if (k === 'live') startCheckout(b.id);
    else if (b.saleId) router.push(`/sales?sale=${b.saleId}`);
  };
  const startResched = (b: CalBk, rebook: boolean) => {
    let d = rebook ? addDaysYmd(b.dayYmd, 7) : b.dayYmd;
    if (d < today) d = today;
    if (!hrsOf(d)?.open) for (let i = 1; i < 8; i++) { const n = addDaysYmd(d, i); if (hrsOf(n)?.open) { d = n; break; } }
    setSelId(b.id); setOpen(true); setMode('resched'); setRs({ day: d, time: null, rebook }); setError(''); setNotice('');
  };

  /* ---------- derived lists (as Mobile.dc.html renderVals) ---------- */
  // "B-1048" is how a booking is shown everywhere, so the search takes it as well as the bare number.
  const sqRef = refDigits(sq);
  const todayList = dayB.filter((b) => !sq || (b.client + ' ' + b.services + ' ' + (b.ref ?? '')).toLowerCase().includes(sq) || (/^\d+$/.test(sqRef) && String(b.ref ?? '').includes(sqRef))).sort((a, b) => a.start - b.start).map(vm);
  const activeCards = todayList.filter((x) => x.k === 'live');
  const upcoming = todayList.filter((x) => x.k !== 'done' && x.k !== 'live');
  const cards = activeCards.length ? activeCards : upcoming.slice(0, 1);
  const laterBk = upcoming.filter((x) => !cards.includes(x));
  const doneBk = todayList.filter((x) => x.k === 'done');
  const blockRows = blocks.filter((b) => b.dayYmd === day && (day !== today || b.end > now) && !sq).map((b) => ({
    start: b.start, startText: fmtMin(b.start), client: BLOCK_KINDS.find((k) => k[0] === b.kind)?.[1] ?? 'Blocked', priceText: '',
    sub: firstName(staffName(b.staffId), '') + ', until ' + fmtMin(b.end),
    label: (BLOCK_KINDS.find((k) => k[0] === b.kind)?.[1] ?? 'Blocked') + ', ' + firstName(staffName(b.staffId), '') + ', ' + fmtMin(b.start) + ' to ' + fmtMin(b.end),
    id: b.id, isBlock: true as const,
  }));
  /** When someone is needed on the day on screen: visits without their waits, and blocked time. */
  const busyOn = (staffId: string) => [...dayB.filter((b) => b.staffId === staffId).flatMap((b) => busyParts(b.start, b.end, b.gaps)), ...blocks.filter((b) => b.staffId === staffId && b.dayYmd === day).map((b) => ({ s: b.start, e: b.end }))];
  // While a colour develops its team member is free, so on the phone's list that time shows as a place to book someone.
  const waitRows = sq || day < today ? [] : dayB.flatMap((b) => waitsOf(b.start, b.gaps).map((w) => ({ b, w }))).filter(({ b, w }) => w.e - w.s >= 15 && (day > today || w.s >= now) && !hit([w], busyOn(b.staffId))).map(({ b, w }) => ({
    start: w.s, startText: fmtMin(w.s), client: 'Free for ' + duration(w.e - w.s), priceText: '', sub: firstName(staffName(b.staffId), '') + ', while ' + firstName(b.client, 'a client') + ' is processing',
    label: 'Book ' + firstName(staffName(b.staffId), '') + ' at ' + fmtMin(w.s) + ', free for ' + duration(w.e - w.s), id: 'wait' + b.id + w.s, isBlock: false as const, book: () => openAt(b.staffId, b.dayYmd, w.s),
  }));
  const row = (x: (typeof todayList)[number]) => ({ start: x.b.start, startText: fmtMin(x.b.start), client: x.b.client, sub: x.sub, priceText: x.priceText, label: x.label, id: x.b.id, style: x.style, isBlock: false as const });
  const laterAll = [...laterBk.map(row), ...blockRows, ...waitRows].sort((a, b) => a.start - b.start), laterDone = doneBk.map(row);
  // Today's appointments whose start time has passed but who were never checked in.
  const laterLate = day === today ? laterAll.filter((r) => !r.isBlock && !('book' in r) && r.start <= now) : [];
  const laterUp = laterAll.filter((r) => !laterLate.includes(r));
  const later = [...laterLate, ...laterUp, ...laterDone];

  const dayHrs = hrsOf(day);
  const statCount = dayB.length, statRevenue = dollars(dayB.reduce((a, b) => a + b.priceCents, 0));
  const nextOpening = (people: { id: string }[]) => {
    if (!dayHrs?.open) return 'Closed';
    const from = Math.max(dayHrs.from, day === today ? Math.ceil(now / STEP) * STEP : 0);
    const t = firstFree(people.map((m) => busyOn(m.id)), from, dayHrs.to, dayB.filter((b) => people.some((m) => m.id === b.staffId)).flatMap((b) => waitsOf(b.start, b.gaps)), STEP);
    return t === undefined ? 'None left' : fmtMin(t);
  };
  const statNext = nextOpening(team);

  const di = dayInfo(day);
  const ws = weekStartOf(day), thisWs = weekStartOf(today);
  const weekDays = Array.from({ length: 7 }, (_, i) => dayInfo(addDaysYmd(ws, i)));
  const wkTitle = ws === thisWs ? 'This week' : ws === addDaysYmd(thisWs, 7) ? 'Next week' : ws === addDaysYmd(thisWs, -7) ? 'Last week' : 'Week of ' + weekDays[0].short;
  const wkRange = weekDays[0].short + ' to ' + weekDays[6].short;
  // One title and one line under it, never the same day twice: Today / Tomorrow / Yesterday over the date, otherwise the date over how far off it is.
  const away = Math.round((Date.parse(day + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
  const near = away === 0 ? 'Today' : away === 1 ? 'Tomorrow' : away === -1 ? 'Yesterday' : '';
  const pageTitle = view === 'week' ? wkTitle : near || di.full;
  const pageSubtitle = view === 'week' ? wkRange : near ? di.full : away > 0 ? 'In ' + away + ' days' : -away + ' days ago';
  const strip = weekDays;

  /* ---------- checkout math ---------- */
  const coMath = (grossC: number) => {
    const disc = cfg.canDiscount ? discountCents(grossC, co.disc) : 0, priceC = grossC - disc;
    const tip = cfg.askTip ? Math.round(grossC * co.tip / 100) : 0;
    const taxAmt = cfg.taxInclusive ? Math.round(priceC * cfg.taxRate / (100 + cfg.taxRate)) : Math.round(priceC * cfg.taxRate / 100);
    return { disc, net: priceC, tip, taxAmt, total: priceC + tip + (cfg.taxInclusive ? 0 : taxAmt) };
  };
  // A card payment on the EFTPOS terminal: its own final step with the result.
  const term = useTerminal(() => router.refresh());
  const cardSale = useRef('');
  const sendToTerminal = async (saleId: string) => {
    cardSale.current = saleId;
    const o = await startCardForSale(saleId);
    if (o.url) { window.location.href = o.url; return; }
    if (o.txn) { term.start(o.txn); return; }
    if (o.error) { term.fail(o.error); return; }
    term.reset(); router.push(`/sales?sale=${saleId}&pay=1`);
  };
  const retryCard = () => { if (!cardSale.current) return; term.begin(); startT(async () => { await sendToTerminal(cardSale.current); }); };
  const finishCard = () => { term.reset(); setMode('view'); setNotice(''); refresh(); };
  // Refund of a paid appointment: asked first (the same box Sales uses), and a card paid on the terminal goes back through the terminal.
  const otherCard = useRef(false);
  const doRefund = (retry = false, unmatched?: boolean) => {
    const saleId = cur?.saleId; if (!saleId) return;
    // Try again repeats the same kind of refund.
    if (unmatched !== undefined) otherCard.current = unmatched;
    if (retry) term.begin();
    startT(async () => {
      setError('');
      const r = await refundSale(saleId, otherCard.current); setConfirmRefund(false);
      if (r.error) { if (retry) term.fail(r.error); else setError(r.error); return; }
      if (r.txn) { setMode('refund'); setOpen(true); term.start(r.txn); return; }
      setNotice(r.notice ?? 'Refund issued'); refresh();
    });
  };
  const finishRefund = () => { term.reset(); setMode('view'); setNotice('Refund issued'); setError(''); refresh(); };
  const backFromRefund = () => { term.reset(); setMode('view'); };
  // Express card payment: the same pending step, tick or cross as checkout, without leaving the calendar.
  const payNow = (id: string) => {
    setSelId(id); setOpen(true); setMode('checkout'); setError(''); setNotice('');
    setCo({ method: 'card', tip: 0, code: '', disc: NO_DISC, svc: null, prods: {}, pkgs: [] });
    if (props.terminal) term.begin();
    startT(async () => {
      const r = await payNowBooking(id);
      if (r.error) { term.reset(); setMode('view'); setError(r.error); return; }
      if (r.url) { window.location.href = r.url; return; }
      if (r.txn) { cardSale.current = r.saleId ?? ''; term.start(r.txn); return; }
      term.reset(); router.push(`/sales?sale=${r.saleId}&pay=1`);
    });
  };
  const charge = () => {
    if (!cur) return;
    const method = co.method as 'card' | 'cash' | 'gift_card';
    // Straight to the pending step; nothing else can be pressed while the terminal is working.
    if (method === 'card' && props.terminal && !co.pkgs.length) term.begin();
    startT(async () => {
      setError('');
      // A package only counts while the service it covers is still on the sale.
      const onSale = co.svc ?? cur.serviceIds;
      const packs = co.pkgs.map((id) => (props.packages?.[cur.clientId ?? ''] ?? []).find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => !!x && onSale.includes(x.serviceId)).map((x) => ({ clientPackageId: x.id, serviceId: x.serviceId }));
      const r = await checkoutBooking(cur.id, method, cfg.askTip ? co.tip : 0, co.code, cfg.canDiscount ? co.disc : undefined, co.svc ?? undefined, Object.entries(co.prods).filter(([, n]) => n > 0).map(([productId, qty]) => ({ productId, qty })), packs);
      if (r.error) { term.reset(); setError(r.error); return; }
      // The visit's card payment was already running on the terminal (the page was left): pick it up, never start a second one.
      if (method === 'card' && r.resume) { term.start(r.resume); return; }
      if (method === 'card' && r.saleId && !r.paid) { await sendToTerminal(r.saleId); return; }
      term.reset(); setMode('view'); setNotice(''); refresh();
    });
  };

  /* ---------- edit booking ---------- */
  const svcMap = new Map(services.map((s) => [s.id, s]));
  // An add-on is done by whoever does its main service, so it follows the main services rather than having its own team list.
  const { offered, hasProvider, lockFor, toggle: toggleSvc } = serviceRules(services, offers);
  const editPlan = () => {
    if (!cur) return null;
    const hrs = hrsOf(cur.dayYmd), close = hrs?.open ? hrs.to : 24 * 60, openAt = hrs?.open ? hrs.from : 0;
    const removed = cur.serviceIds.filter((id) => svcMap.has(id) && !ed.ids.includes(id));
    const added = ed.ids.filter((id) => !cur.serviceIds.includes(id) && offered(id, cur.staffId));
    const extraIds = ed.ids.filter((id) => !cur.serviceIds.includes(id) && !offered(id, cur.staffId));
    const gaps = gapsOf([...(cur.lines ?? []).filter((l) => !removed.includes(l.id)), ...added.map((id) => svcMap.get(id)!).map((x) => ({ id: x.id, dur: x.dur, gapAfter: x.gapAfter, gap: x.gap }))]);
    const dur = (cur.end - cur.start) - removed.reduce((a, id) => a + (cur.lineMins?.[id] ?? svcMap.get(id)!.dur), 0) + added.reduce((a, id) => a + (svcMap.get(id)?.dur ?? 0), 0);
    const priceC = cur.priceCents - removed.reduce((a, id) => a + svcMap.get(id)!.priceCents, 0) + added.reduce((a, id) => a + (svcMap.get(id)?.priceCents ?? 0), 0);
    const start = ed.start ?? cur.start;
    const occ = (staffId: string, except?: string) => [
      ...bookings.filter((x) => x.dayYmd === cur.dayYmd && x.staffId === staffId && x.id !== except).flatMap((x) => busyParts(x.start, x.end, x.gaps).map((p) => ({ ...p, who: x.client }))),
      ...blocks.filter((x) => x.dayYmd === cur.dayYmd && x.staffId === staffId).map((x) => ({ s: x.start, e: x.end, who: 'a blocked period' })),
    ];
    const clash = (t: number) => {
      if (t + dur > close) return { kind: 'late' as const };
      const c = hit(busyParts(t, t + dur, gaps), occ(cur.staffId, cur.id));
      return c ? { kind: 'busy' as const, with: c } : null;
    };
    const problem = dur > 0 ? clash(start) : null;
    const slots = startTimes(openAt, close, bookings.filter((x) => x.dayYmd === cur.dayYmd).flatMap((x) => waitsOf(x.start, x.gaps)), STEP);
    const alts = problem ? slots.filter((t) => !clash(t) && !(cur.dayYmd === today && t < now)).sort((x, y) => Math.abs(x - cur.start) - Math.abs(y - cur.start)).slice(0, 8).sort((x, y) => x - y) : [];
    const mainEnd = start + dur;
    const taken: { who: string; s: number; e: number }[] = [];
    const extras = extraIds.map((id) => {
      const svc = svcMap.get(id)!, sid = (offers[id] ?? [])[0];
      let at: number | undefined;
      if (sid) {
        const free = (t: number) => (cur.dayYmd !== today || t >= now) && t + svc.dur <= close && !hit(busyParts(t, t + svc.dur, gapsOf([svc])), [...occ(sid), ...taken.filter((k) => k.who === sid)]);
        at = slots.find((t) => t >= mainEnd && free(t)) ?? slots.find((t) => t + svc.dur <= start && free(t));
        if (at !== undefined) taken.push(...busyParts(at, at + svc.dur, gapsOf([svc])).map((p) => ({ ...p, who: sid })));
      }
      return { svc, sid, member: sid ? staffName(sid) : '', f: sid ? firstName(staffName(sid), '') : '', at };
    });
    return { removed, added, extras, dur, gaps, priceC, start, problem, alts, mainEnd, f: firstName(staffName(cur.staffId), ''), empty: dur <= 0 };
  };
  const saveEdit = () => {
    const pl = editPlan(); if (!pl || !cur) return;
    if (pl.empty) { setError('Keep at least one service on the appointment.'); return; }
    if (pl.problem) { setError('The extra time does not fit yet. Pick one of the start times above, or remove a service.'); return; }
    const bad = pl.extras.find((x) => x.at === undefined);
    if (bad) { setError(bad.sid ? bad.f + ' has no free time for ' + bad.svc.name + ' that day. Remove it or pick another day first.' : 'No one offers ' + bad.svc.name + ' yet, so it cannot be added. Remove it first.'); return; }
    const msg = pl.extras.length ? 'Updated, ' + pl.extras.map((x) => x.svc.name + ' with ' + x.f + ' at ' + fmtMin(x.at!)).join(', ') : firstName(cur.client, '') + "'s appointment updated";
    act(() => editBooking(cur.id, cur.dayYmd, pl.start, pl.removed, pl.added, pl.extras.map((x) => ({ serviceId: x.svc.id, staffId: x.sid!, startMin: x.at! }))), msg, () => { setOpen(false); setMode('view'); });
  };

  /* ---------- running late ---------- */
  const [lf, setLf] = useState({ s: '', mins: 30, tell: true });
  const openLate = () => { setLf({ s: team[0]?.id ?? '', mins: 30, tell: true }); setMode('late'); setOpen(true); setError(''); setNotice(''); };
  const lateList = bookings.filter((b) => b.staffId === lf.s && b.dayYmd === day && (b.status === 'pending' || b.status === 'confirmed')).sort((a, b) => a.start - b.start);
  const saveLate = () => {
    if (!lf.s) { setError('Choose a team member.'); return; }
    if (!lateList.length) { setError('There is nothing left to move for them on this day.'); return; }
    act(() => delayStaffDay(lf.s, day, lf.mins, lf.tell), 'Appointments moved', () => { setOpen(false); setMode('view'); });
  };

  /* ---------- block ---------- */
  const bfDur = bf.dur === -1 ? (av ? av.to - av.from : 0) : bf.dur;
  const saveBlock = () => {
    if (!bf.s) { setError('Choose a team member.'); return; }
    if (bf.start === null) { setError('Choose a start time from the list.'); return; }
    if (reason(bf.day, bf.start, bfDur)) { setError('That time is not free. Pick another from the list.'); return; }
    const label = BLOCK_KINDS.find((k) => k[0] === bf.kind)![1];
    act(() => createBlock(bf.s, bf.day, bf.start!, bfDur, bf.kind), label + ' blocked for ' + firstName(staffName(bf.s), ''), () => { setOpen(false); setMode('view'); });
  };

  /* ---------- reschedule ---------- */
  // Booking again uses each service as it is now; a move keeps the appointment exactly as long as it is.
  const again = rs.rebook && cur ? cur.serviceIds.map((id) => services.find((x) => x.id === id)).filter((x): x is CalService => !!x) : [];
  const rsDur = again.length ? again.reduce((a, x) => a + x.dur, 0) : cur ? cur.end - cur.start : 0, rsGaps = again.length ? gapsOf(again) : cur?.gaps ?? [];
  const moveBooking = () => {
    if (!cur) return;
    if (rs.time === null) { setError('Choose a new time from the list.'); return; }
    if (reason(rs.day, rs.time, rsDur, rsGaps)) { setError('That time is no longer free. Pick another from the list.'); return; }
    const when = dayInfo(rs.day).short + ', ' + fmtMin(rs.time);
    if (rs.rebook) act(() => rebookBooking(cur.id, rs.day, rs.time!), firstName(cur.client, '') + ' booked again for ' + when, () => { setOpen(false); setMode('view'); });
    else act(() => rescheduleBooking(cur.id, rs.day, rs.time!), firstName(cur.client, '') + ' moved to ' + when, () => { setOpen(false); setMode('view'); });
  };

  /* ---------- walk-in ---------- */
  const wiSvc = wi.svc ? svcMap.get(wi.svc) ?? null : null;
  let wiPlanText = 'Pick a service to see who is free.', wiPlanCss = note('#F4F5F7', '#5E6673');
  if (wiSvc && plan) {
    if ('startsAt' in plan) { wiPlanText = firstName(plan.staff, '') + ' is free ' + (plan.nowish ? 'now' : 'from ' + plan.label) + '. ' + plan.label + ' to ' + fmtMin(minutesFromIso(plan.startsAt!) + wiSvc.dur) + ', ' + duration(wiSvc.dur) + ', ' + dollars(wiSvc.priceCents) + '.'; wiPlanCss = noteTone('green'); }
    else if ('none' in plan) { wiPlanText = 'No free time today for ' + wiSvc.name + (wi.pro === 'any' ? '.' : ' with that team member.'); wiPlanCss = noteTone('red'); }
  }
  function minutesFromIso(iso: string) {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(iso));
    return Number(p.find((x) => x.type === 'hour')!.value) * 60 + Number(p.find((x) => x.type === 'minute')!.value);
  }
  const addWalkin = (pay: boolean) => {
    if (!wi.name.trim()) { setError("Add the client's name."); return; }
    if (!wi.svc) { setError('Choose a service.'); return; }
    startT(async () => {
      setError('');
      const r = await addWalkIn(wi.name, wi.clientId, wi.svc!, wi.pro);
      if (r.error) { setError(r.error); return; }
      setWi({ name: '', clientId: null, svc: null, pro: 'any', cat: '' });
      if (pay && r.id) { await checkInBooking(r.id); startCheckout(r.id); }
      else { setOpen(false); setMode('view'); setNotice(r.note ?? ''); }
      refresh();
    });
  };


  /* ---------- new appointment ---------- */
  const firstOpenDay = (from: string) => { for (let i = 0; i < 14; i++) { const d = addDaysYmd(from, i); if (hrsOf(d)?.open) return d; } return from; };
  const blank = (d: string) => ({ client: '', clientId: null as string | null, services: [] as string[], staff: '', day: d, time: null as number | null, /** Started by clicking an empty time on the calendar: who and when are already chosen. */ pre: null as { staff: string; day: string; time: number } | null });
  const [nf, setNf] = useState(blank(firstOpenDay(day < today ? today : day)));
  const [amap, setAmap] = useState<Record<string, NonNullable<Avail> extends infer A ? Omit<A, 'key'> : never>>({});
  const chk = (a: (typeof amap)[string] | undefined, d: string, t: number, dur: number, gaps: Gap[] = []) => {
    if (!a) return 'loading';
    if (!a.open) return 'closed';
    if (d === today && t < now) return 'past';
    if (t < a.from || t + dur > a.to) return 'late';
    if (hit(busyParts(t, t + dur, gaps), a.busy)) return 'busy';
    return '';
  };
  const nPlan = () => {
    const sel = nf.services.map((i) => svcMap.get(i)).filter(Boolean) as CalService[];
    const same = nf.staff ? sel.filter((x) => offered(x.id, nf.staff)) : sel;
    const dur = same.length ? same.reduce((a, x) => a + x.dur, 0) : 30;
    // Services someone else does are separate bookings, one after another straight after the main visit: a client is never in two chairs at once.
    // `off` is how many minutes after the start each one begins.
    let off = dur;
    const others = nf.staff ? sel.filter((x) => !offered(x.id, nf.staff)).map((x) => { const o = { svc: x, sid: (offers[x.id] ?? [])[0] as string | undefined, off }; off += x.dur; return o; }) : [];
    return { sel, same, others, gaps: gapsOf(same), dur, end: off, priceC: sel.reduce((a, x) => a + x.priceCents, 0), mins: sel.reduce((a, x) => a + x.dur, 0) };
  };
  // With no team member picked yet, a slot is free if anyone who offers every chosen service is free.
  const nCands = () => team.filter((t) => nf.services.every((id) => offered(id, t.id))).map((t) => t.id);
  const nKeys = mode !== 'new' ? [] : (nf.staff ? Array.from(new Set([nf.staff, ...(nPlan().others.map((o) => o.sid).filter(Boolean) as string[])])) : nCands()).map((sid) => `${nf.day}|${sid}`);
  const nKeyStr = nKeys.join(',');
  useEffect(() => {
    nKeys.filter((k) => !amap[k]).forEach((k) => {
      const [d, sid] = k.split('|');
      dayAvailability(d, sid).then((r) => setAmap((m) => ({ ...m, [k]: r })));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nKeyStr]);
  const nWhy = (t: number) => {
    const p = nPlan();
    if (!nf.staff) {
      const h = hrsOf(nf.day); if (!h?.open) return 'closed'; if (nf.day === today && t < now) return 'past'; if (t + p.dur > h.to) return 'late';
      const ws = nCands().map((sid) => chk(amap[`${nf.day}|${sid}`], nf.day, t, p.dur, p.gaps));
      if (!ws.length) return 'busy';
      return ws.includes('') ? '' : ws.includes('loading') ? 'loading' : 'busy';
    }
    const w = chk(amap[`${nf.day}|${nf.staff}`], nf.day, t, p.dur, p.gaps); if (w) return w;
    for (const o of p.others) { if (!o.sid || chk(amap[`${nf.day}|${o.sid}`], nf.day, t + o.off, o.svc.dur, gapsOf([o.svc]))) return 'busy'; }
    return '';
  };
  /** When the main team member is free at `t` but someone doing a separate service is not: who, what and when, for the note on the time step. */
  const nOtherBusy = (t: number) => {
    const p = nPlan();
    if (!nf.staff || chk(amap[`${nf.day}|${nf.staff}`], nf.day, t, p.dur, p.gaps)) return null;
    const o = p.others.find((x) => !x.sid || chk(amap[`${nf.day}|${x.sid}`], nf.day, t + x.off, x.svc.dur, gapsOf([x.svc])));
    return o ? { name: o.sid ? staffName(o.sid) : '', svc: o.svc.name, at: t + o.off } : null;
  };
  // The time that was clicked may sit between the half hours, so it joins the list.
  const withPre = (l: number[]) => (nf.pre && nf.pre.day === nf.day && nf.pre.staff === nf.staff && !l.includes(nf.pre.time) ? [...l, nf.pre.time].sort((a, b) => a - b) : l);
  const nSlots = (() => {
    if (nf.staff) { const a = amap[`${nf.day}|${nf.staff}`]; return a && a.open ? withPre(startTimes(a.from, a.to, a.waits, STEP)) : []; }
    const h = hrsOf(nf.day); return h?.open ? startTimes(h.from, h.to, nCands().flatMap((sid) => amap[`${nf.day}|${sid}`]?.waits ?? []), STEP) : [];
  })();
  const nFirstSvc = svcMap.get(nf.services[0]);
  // A team member is available to pick if they offer any chosen service, so the order the services were chosen in does not matter.
  // With one person who could do the chosen services (a solo salon, or one specialist) there is nothing to choose, so they are picked and the step is left out.
  const nLone = team.length === 1 ? team[0].id : nf.services.length && nCands().length === 1 ? nCands()[0] : null;
  // The person whose time was clicked keeps the booking while they offer any of the chosen services; what they don't offer becomes a separate booking.
  const preHolds = !!nf.pre && nf.staff === nf.pre.staff && nf.services.some((id) => offered(id, nf.pre!.staff));
  useEffect(() => { if (mode === 'new' && nLone && nf.staff !== nLone && !preHolds) setNf((n) => ({ ...n, staff: nLone, time: null })); }, [nLone, mode, nf.staff, preHolds]); // eslint-disable-line react-hooks/exhaustive-deps
  const wiLone = team.length === 1 ? team[0].id : wi.svc && team.filter((t) => offered(wi.svc!, t.id)).length === 1 ? team.find((t) => offered(wi.svc!, t.id))!.id : null;
  const nOffers = (sid: string) => !nf.services.length || nf.services.some((id) => offered(id, sid));
  const nPickSvc = (id: string) => {
    // Keep the sheet where it was: choosing or dropping a service must not scroll it back to the top.
    let sc: HTMLElement | null = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    while (sc && !(sc.scrollHeight > sc.clientHeight && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    const top = sc?.scrollTop ?? 0;
    if (sc) { const keep = sc; requestAnimationFrame(() => { keep.scrollTop = top; requestAnimationFrame(() => { keep.scrollTop = top; }); }); }
    let ids = nf.services.includes(id) ? nf.services.filter((i) => i !== id) : [...nf.services, id];
    ids = ids.filter((i) => { const sv = svcMap.get(i); return !sv?.addon || (sv.parents ?? []).some((p) => ids.includes(p)); });
    const f0 = svcMap.get(ids[0]);
    let staff = nf.staff;
    if (staff && ids.length && !ids.some((i) => offered(i, staff))) staff = '';
    // Started from a team member's time on the calendar: they stay picked whenever they offer any of the chosen services,
    // also after a first service they don't offer, so the clicked person and time carry through.
    if (nf.pre && (!ids.length || ids.some((i) => offered(i, nf.pre!.staff)))) staff = nf.pre.staff;
    if (f0 && !staff) { const c = offers[f0.id] ?? []; if (c.length === 1) staff = c[0]; }
    setNf({ ...nf, services: ids, staff, time: nf.pre && staff === nf.pre.staff && nf.day === nf.pre.day ? nf.pre.time : null }); setError('');
  };
  const openNew = () => { setNf(blank(firstOpenDay(day < today ? today : day))); setAmap({}); setMode('new'); setOpen(true); setError(''); setNotice(''); };
  /** A new appointment at the time that was clicked on the calendar. */
  const openAt = (staff: string, ymd: string, time: number) => { openNew(); setNf({ ...blank(ymd), staff, time, pre: { staff, day: ymd, time } }); };
  /** The clicked time is still the chosen one. */
  const nKept = !!nf.pre && nf.staff === nf.pre.staff && nf.day === nf.pre.day && nf.time === nf.pre.time;
  const [pendingSel, setPendingSel] = useState<string | null>(null);
  useEffect(() => { if (props.initialNew) { openNew(); if (props.initialClient) setNf((n) => ({ ...n, client: props.initialClient!, clientId: props.initialClientId ?? null })); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Opened from a link (for example the inbox): show that booking.
  const openKey = useSearchParams().get('o'); // the search box marks each link, so the same booking can be opened again
  useEffect(() => { if (props.initialSel) { setSelId(props.initialSel); setOpen(true); setMode('view'); setError(''); setNotice(''); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.initialSel, openKey]);
  const createNew = (repeat: { dayYmd: string; startMin: number }[] = []) => {
    const p = nPlan(); const name = nf.client.trim();
    if (!name) { setError("Add the client's name."); return; }
    if (!p.sel.length) { setError('Choose a service.'); return; }
    if (!nf.staff) { setError('Choose a team member.'); return; }
    if (!hrsOf(nf.day)?.open) { setError('The salon is closed on that day.'); return; }
    const orphan = p.others.find((o) => !o.sid); if (orphan) { setError('No one offers ' + orphan.svc.name + ' yet. Remove it, or assign it to a team member in Services.'); return; }
    if (nf.time === null) { setError('Choose a time from the list.'); return; }
    if (nWhy(nf.time)) { setError('That time is no longer free. Pick another from the list.'); return; }
    const known = nf.clientId ? { id: nf.clientId } : null;
    startT(async () => {
      setError('');
      const r = await createNewAppointment(name, known?.id ?? null, nf.staff, nf.day, nf.time!, p.same.map((x) => x.id), p.others.map((o) => ({ serviceId: o.svc.id, staffId: o.sid! })), repeat);
      if (r.error) { setError(r.error); if (r.id) refresh(); return; }
      const d = nf.day;
      if (props.onCreated) { props.onCreated({ id: r.id, day: d }); return; }
      setSelId(r.id ?? null); setPendingSel(r.id ?? null); setNf(blank(d)); setAmap({}); setMode('view'); setOpen(false); setError('');
      if (repeat.length) setNotice(name + ' booked for ' + (repeat.length + 1) + ' dates');
      if (d !== day) router.push(`/calendar?d=${d}&v=${view === 'week' ? 'week' : 'day'}`); else refresh();
    });
  };

  /* ---------- desktop layout data ---------- */
  const [staffSel, setStaffSel] = useState(props.staffFilter);
  const wkStaff = staffSel === 'all' ? team[0]?.id ?? '' : staffSel;
  const viewEvents = view === 'week' ? bookings.filter((b) => b.staffId === wkStaff) : dayB;
  const openDays = hours.filter((h) => h.open);
  const gStart = openDays.length ? Math.floor(Math.min(...openDays.map((h) => h.from)) / 60) : 8;
  const gEnd = openDays.length ? Math.ceil(Math.max(...openDays.map((h) => h.to)) / 60) : 18;
  const gHours = Array.from({ length: gEnd - gStart }, (_, i) => gStart + i);
  const HOUR_PX = 72;
  const nowTop = (now / 60 - gStart) * HOUR_PX;
  const [sres, setSres] = useState<SearchHit[] | null>(null);
  useEffect(() => {
    const q = query.trim();
    if (!props.remoteSearch || !q) { setSres(null); return; }
    let live = true;
    const t = setTimeout(() => { searchBookings(q).then((r) => { if (live) setSres(r); }); }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [query, props.remoteSearch]);
  useEffect(() => { if (pendingSel && bookings.some((b) => b.id === pendingSel)) setPendingSel(null); }, [bookings, pendingSel]);

  // The appointment that is open has gone (the client cancelled it, or someone moved it to another day): say so instead of leaving an empty panel.
  const had = useRef<string | null>(null);
  useEffect(() => {
    if (cur) { had.current = cur.id; return; }
    const gone = had.current !== null && had.current === selId; if (busy) return;
    had.current = null;
    if (gone && open && term.phase !== 'pending' && ['view', 'edit', 'resched', 'repeat', 'message', 'checkout'].includes(mode)) { setOpen(false); setMode('view'); setError(''); setTimeout(() => { if (!newsJustShown()) setNotice('That appointment was just cancelled or moved to another day'); }, 1200); } // "Mia cancelled Fri 18 Dec" says more, so it goes first
  }, [cur, selId, open, mode, busy, term.phase]);

  // The other dates of a repeat, for the panel and for cancelling the rest of them.
  const [series, setSeries] = useState<{ id: string; list: SeriesDate[] } | null>(null);
  const seriesId = open ? cur?.seriesId ?? null : null;
  useEffect(() => {
    if (!seriesId) return;
    let live = true;
    loadSeries(seriesId).then((list) => { if (live) setSeries({ id: seriesId, list }); }).catch(() => {});
    return () => { live = false; };
  }, [seriesId, props.bookings]);
  const dates = cur?.seriesId && series?.id === cur.seriesId ? series.list : [];
  const seriesAt = cur ? dates.findIndex((x) => x.id === cur.id) : -1;
  /** How many after this one would go with it. */
  const seriesLater = seriesAt < 0 ? 0 : dates.slice(seriesAt + 1).filter((x) => x.status === 'pending' || x.status === 'confirmed').length;

  const close = () => { if (term.phase === 'pending') return; setOpen(false); setMode('view'); setError(''); };
  const backToView = () => { setMode('view'); setError(''); };
  const hasError = !!error;
  const sel = cur ? vm(cur) : null;
  const seg = (on: boolean) => 'flex:1 1 0;height:44px;border:0;border-radius:999px;font-size:14px;font-weight:500;background:' + (on ? '#0E1116' : 'transparent') + ';color:' + (on ? '#FFFFFF' : '#0E1116');

  /* ---------- week cards ---------- */
  const wkCards = view === 'week' ? weekDays.map((d) => {
    const hrs = hrsOf(d.ymd);
    const bk = bookings.filter((b) => b.dayYmd === d.ymd);
    const revenue = bk.reduce((a, b) => a + b.priceCents, 0), booked = bk.reduce((a, b) => a + handsOn(b.start, b.end, b.gaps), 0);
    const rows = [
      ...bk.map((b) => { const v = vm(b); return { start: b.start, startText: fmtMin(b.start), client: b.client, sub: b.services + ' with ' + v.f + (b.walkin ? ', walk-in' : ''), priceText: v.priceText, dot: v.tone.fg, isBlock: false, pick: () => openBooking(b.id) }; }),
      ...blocks.filter((b) => b.dayYmd === d.ymd).map((b) => ({ start: b.start, startText: fmtMin(b.start), client: BLOCK_KINDS.find((k) => k[0] === b.kind)?.[1] ?? 'Blocked', sub: firstName(staffName(b.staffId), '') + ', until ' + fmtMin(b.end), priceText: '', dot: '#C4C9D2', isBlock: true, pick: () => openBlock(b.id) })),
    ].sort((a, b) => a.start - b.start);
    const cap = hrs?.open ? Math.max(1, team.length) * (hrs.to - hrs.from) : 0;
    const util = cap ? Math.min(100, Math.round(booked / cap * 100)) : 0;
    const isOpen = !!wkOpen[d.ymd], limit = 5;
    return { d, hrs, rows, shown: isOpen ? rows : rows.slice(0, limit), util, isOpen, limit, summary: !hrs?.open ? 'Closed' : plural(bk.length, 'appointment') + ', ' + dollars(revenue) };
  }) : [];

  const nLock = lockFor(nf.services), edLock = lockFor(ed.ids);
  return { nextOpening, rsDur, rsGaps, dates, seriesAt, seriesLater, changeStatus, openAt, nKept, nLone: preHolds ? null : nLone, wiLone, solo: team.length === 1, laterUp, laterLate, laterDone, nLock, edLock, lockFor, HOUR_PX, act, activeCards, addWalkin, amap, av, avail, availKey, backToView, bf, bfDur, blank, blockId, blockRows, blocks, bookings, busy, bvB, cards, cfg, charge, chk, close, co, coMath, createNew, cur, day, dayB, dayHrs, days14, di, doneBk, ed, editPlan, error, firstOpenDay, gEnd, gHours, gStart, go, hasError, hours, hrsOf, closedWhy, cancelAsk, setCancelAsk, later, laterBk, minutesFromIso, mode, moveBooking, nFirstSvc, nKeyStr, nKeys, nOffers, nPickSvc, nPlan, nSlots, nWhy, nOtherBusy, nf, notice, now, nowTop, offered, offers, open, openBlock, openBooking, openDays, openNew, pageSubtitle, pageTitle, pendingSel, plan, primary, query, reason, refresh, router, row, rs, saveBlock, saveEdit, searchOpen, seg, sel, selId, services, setAmap, setAvail, setBf, setBlockId, setCo, setEd, setError, setMode, setNf, setNotice, setNow, setOpen, setPendingSel, setPlan, setQuery, setRs, setSearchOpen, setSelId, setSres, setStaffSel, setWi, setWkOpen, slotsFor, sq, sres, staffName, staffSel, startCheckout, startResched, startT, statCount, statRevenue, statNext, strip, svcMap, team, today, todayList, tz, upcoming, view, viewEvents, vm, weekDays, wi, wiPlanText, wiPlanCss, wiSvc, wkCards, wkOpen, wkRange, wkStaff, wkTitle, ws, msg, setMsg, startMessage, sendMessage, started, markNoShow, lf, setLf, openLate, lateList, saveLate, confirmRefund, setConfirmRefund, doRefund, finishRefund, backFromRefund, products: props.products ?? [], packages: props.packages ?? {}, term, retryCard, finishCard, payNow, toggleSvc };
}
