'use client';
// The client's appointment page, drawn like the booking confirmation: the same frame and salon header as the salon, booking and account
// pages, the appointment on the left and a white card with the total and the buttons on the right. On a phone the buttons sit in a bar
// pinned to the bottom. Rescheduling and cancelling are steps inside the page.
import { DayStrip, TimeGrid } from '@/components/DayTimePicker';
import { CardRow, CardRows } from '@/components/PageFlow';
import { clock12, duration, makeMoney, timeRange } from '@/lib/display';
import { addDaysYmd, dayInfo as dayOf } from '@/lib/cal';
import { TONE } from '@/lib/tones';
import { BLACK, Chip, DANGER, FieldError, Notice, OUTLINE, filterChipCss, dim } from '@/components/ui';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useRouter } from 'next/navigation';
import { S } from '../../(dash)/calendar/pickers';
import { DetailRows, ICONS } from '../../(dash)/calendar/wizardUi';
import { cancelBooking, manageSlots, moveBooking } from './actions';
import { AcctFrame } from '@/app/b/[slug]/account/Frame';
import { OpenPill } from '@/app/b/[slug]/parts';
import { publicStatus } from './shared';

type Item = { name: string; dur: number; cents: number };
type Props = {
  area: string; open: { now: boolean; title: string } | null;
  bookingRef: string; token: string; salonName: string; slug: string; address: string; currency: string; staffName: string; status: string;
  items: Item[]; startYmd: string; startMin: number; canAct: boolean; free: boolean; deadline: string;
  hours: ({ from: string; to: string } | null)[]; today: string; windowDays: number;
  /** Forms this client still has to complete before the visit. */
  forms?: { names: string[]; url: string } | null;
  /** Where to add the appointment to a calendar: a file for Apple and Outlook, and a Google Calendar link. */
  cal?: { ics: string; google: string } | null;
};
const REASONS = ['Change of plans', 'Found another time', 'Something else'];
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const dayInfo = (ymd: string) => { const d = dayOf(ymd); return { ymd, abbr: d.abbr, num: d.num, month: d.month.slice(0, 3), dow: d.wd, name: d.weekday, full: d.full, short: d.short }; };

function useManage(p: Props) {
  const days = useMemo(() => Array.from({ length: Math.min(p.windowDays, 57) }, (_, i) => dayInfo(addDaysYmd(p.today, i))), [p.today, p.windowDays]);
  const money = useMemo(() => makeMoney(p.currency), [p.currency]);
  const [mode, setMode] = useState<'view' | 'resched' | 'cancel'>('view');
  const [cancelled, setCancelled] = useState(p.status === 'cancelled');
  const [when, setWhen] = useState({ ymd: p.startYmd, min: p.startMin });
  const router = useRouter();
  const [pol, setPol] = useState({ free: p.free, deadline: p.deadline });
  const startIdx = days.findIndex((d) => d.ymd === p.startYmd);
  const [notice, setNotice] = useState('');
  const [rs, setRs] = useState<{ day: number; time: number | null; iso: string }>({ day: Math.max(0, startIdx), time: null, iso: '' });
  const [reason, setReason] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [slots, setSlots] = useState<{ iso: string; min: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [slotErr, setSlotErr] = useState('');
  const req = useRef(0);
  const totalDur = p.items.reduce((a, i) => a + i.dur, 0), totalCents = p.items.reduce((a, i) => a + i.cents, 0);
  const hoursDay = p.hours[days[rs.day].dow];
  const whenDay = dayInfo(when.ymd);

  useEffect(() => {
    if (mode !== 'resched') return;
    if (!hoursDay) { setSlots([]); setLoading(false); setSlotErr(''); return; }
    const id = ++req.current; setLoading(true); setSlotErr('');
    manageSlots(p.token, days[rs.day].ymd).then((r) => { if (id !== req.current) return; setSlots(r.slots); setSlotErr(r.error ?? ''); setLoading(false); })
      .catch(() => { if (id !== req.current) return; setSlots([]); setSlotErr('Could not load times. Please try again.'); setLoading(false); });
  }, [mode, rs.day, hoursDay ? 1 : 0, p.token]); // eslint-disable-line react-hooks/exhaustive-deps

  const grid = useMemo(() => {
    const set = new Set<number>();
    if (hoursDay) for (let m = toMin(hoursDay.from); m < toMin(hoursDay.to); m += 30) set.add(m);
    for (const s of slots) set.add(s.min);
    return hoursDay ? [...set].sort((a, b) => a - b) : [];
  }, [hoursDay, slots]);
  const open = new Map(slots.map((s) => [s.min, s.iso]));

  const openResched = () => { setMode('resched'); setRs({ day: Math.max(0, startIdx), time: null, iso: '' }); setError(''); setNotice(''); };
  const openCancel = () => { setMode('cancel'); setReason(null); setNotice(''); setError(''); };
  const keep = () => { setMode('view'); setError(''); };
  const pickDay = (i: number) => { setRs({ day: i, time: null, iso: '' }); setError(''); };
  const pickTime = (min: number, iso: string) => { setRs({ ...rs, time: min, iso }); setError(''); };
  const confirmResched = async () => {
    if (busy) return;
    if (rs.time === null) { setError('Pick a new time from the list.'); return; }
    if (days[rs.day].ymd === when.ymd && rs.time === when.min) { setError('That is your current time. Pick a different one.'); return; }
    setBusy(true);
    try {
      const r = await moveBooking(p.token, rs.iso);
      if (r.error) { setError(r.error); return; }
      setWhen({ ymd: days[rs.day].ymd, min: rs.time }); setPol({ free: !!r.free, deadline: r.deadline ?? '' });
      setMode('view'); setError(''); setNotice('Moved to ' + days[rs.day].short + ', ' + clock12(rs.time));
      router.refresh(); // the calendar links are made on the server, so they pick up the new time
    } catch { setError('Something went wrong. Please try again.'); } finally { setBusy(false); }
  };
  const confirmCancel = async () => {
    if (busy) return; setBusy(true);
    try {
      const r = await cancelBooking(p.token, reason ?? '');
      if (r.error) { setError(r.error); return; }
      setCancelled(true); setMode('view'); setError('');
    } catch { setError('Something went wrong. Please try again.'); } finally { setBusy(false); }
  };
  const cancelNote = pol.free ? 'You will not be charged.' : 'A late cancellation fee may apply, as free cancellation has ended.';
  const policyLine = pol.free ? 'Free cancellation until ' + pol.deadline + '.' : 'Free cancellation has ended for this appointment. A late cancellation fee may apply.';
  const changeLine = rs.time !== null ? 'From ' + whenDay.short + ', ' + clock12(when.min) + ' to ' + days[rs.day].short + ', ' + clock12(rs.time) : 'Pick a new day and time. Your appointment takes ' + duration(totalDur) + '.';
  return { p, days, money, mode, cancelled, when, whenDay, notice, rs, reason, setReason, error, busy, loading, slotErr, slots, grid, open, totalDur, totalCents, hoursDay,
    openResched, openCancel, keep, pickDay, pickTime, confirmResched, confirmCancel, cancelNote, policyLine, changeLine };
}
type M = ReturnType<typeof useManage>;

// The buttons stack in the computer's card and sit side by side in the phone's bottom bar.
const fit = (stack: boolean) => (stack ? ';flex:0 0 auto;width:100%' : ';flex:1 1 140px');
const PANEL = 'box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:16px;display:flex;flex-direction:column;gap:14px;min-width:0';
const H3 = 'margin:0;font-size:16px;font-weight:600;letter-spacing:-0.01em';
const SUB = 'margin:6px 0 0;color:#5E6673;font-size:15px;line-height:1.45;overflow-wrap:anywhere';
const PIN = <><path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>;
type State = 'view' | 'resched' | 'cancel' | 'cancelled';

/** True on a computer. Only read by the steps opened with a button, which are never drawn on the server. */
function useWide() {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width:768px)').matches);
  useEffect(() => { const mq = window.matchMedia('(min-width:768px)'); const f = () => setWide(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, []);
  return wide;
}

function Title({ title, sub, chip }: { title: string; sub?: string; chip?: React.ReactNode }) {
  return (
    <div style={S('min-width:0')}>
      <div style={S('display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px')}>
        <h1 className="mg-h1" style={S('margin:0;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>{title}</h1>
        {chip}
      </div>
      {!!sub && <p style={S(SUB)}>{sub}</p>}
    </div>
  );
}

function When({ m }: { m: M }) {
  return <DetailRows go={() => {}} rows={[
    { icon: ICONS.day, text: m.whenDay.full },
    { icon: ICONS.time, text: timeRange(clock12(m.when.min), clock12(m.when.min + m.totalDur)) },
    ...(m.p.staffName ? [{ icon: ICONS.person, text: m.p.staffName }] : []),
    ...(m.p.address ? [{ icon: PIN, text: m.p.address }] : []),
  ]} />;
}

function Services({ m }: { m: M }) {
  return (
    <div style={S('display:flex;flex-direction:column;gap:10px;padding:16px;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px')}>
      <h3 style={S(H3)}>Services</h3>
      {m.p.items.map((it, i) => (
        <div key={i} style={S('display:flex;align-items:center;gap:12px')}>
          <span style={S('flex:0 0 4px;align-self:stretch;border-radius:999px;background:#B9AEFB')} />
          <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{it.name}</span><span style={S('display:block;font-size:13px;color:#5E6673')}>{duration(it.dur)}</span></span>
          <span style={S('flex:0 0 auto;font-size:14.5px;font-weight:500')}>{m.money(it.cents)}</span>
        </div>
      ))}
      {/* On a computer the total sits once, in the card on the right. */}
      <div className="only-m" style={S('justify-content:space-between;align-items:baseline;gap:12px;padding-top:10px;border-top:1px solid #EEF0F3')}><span style={S('color:#5E6673')}>Total, pay at the salon</span><span style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{m.money(m.totalCents)}</span></div>
    </div>
  );
}

/** The same three calendar buttons as the booking confirmation. */
function Calendar({ m }: { m: M }) {
  const { cal } = m.p;
  if (!cal) return null;
  const at = (min: number) => m.when.ymd + 'T' + String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0') + ':00';
  const e = encodeURIComponent;
  const outlook = 'https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=' + e(m.p.items.map((x) => x.name).join(' + ') + ' at ' + m.p.salonName)
    + '&startdt=' + at(m.when.min) + '&enddt=' + at(m.when.min + m.totalDur) + '&body=' + e('Booked with ' + m.p.staffName + '.') + '&location=' + e(m.p.address);
  const css = OUTLINE + ';flex:1 1 90px;height:44px;font-size:14px;text-decoration:none';
  return (
    <div role="group" aria-label="Add to calendar" style={S('display:flex;flex-direction:column;gap:12px;padding:16px;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px')}>
      <h3 style={S(H3)}>Add to your calendar</h3>
      <div style={S('display:flex;flex-wrap:wrap;gap:8px')}>
        <a href={cal.ics} download="appointment.ics" className="ghost" style={S(css)}>Apple or file</a>
        <a href={cal.google} target="_blank" rel="noopener noreferrer" className="ghost" style={S(css)}>Google</a>
        <a href={outlook} target="_blank" rel="noopener noreferrer" className="ghost" style={S(css)}>Outlook</a>
      </div>
    </div>
  );
}

function Picker({ m }: { m: M }) {
  const { p } = m;
  const wide = useWide();
  const cols = wide ? 'repeat(auto-fill,minmax(104px,1fr))' : 'repeat(3,minmax(0,1fr))';
  const panel = PANEL + (wide ? ';padding:20px' : '');
  const note = (t: string, bad?: boolean) => <div role="status" style={S('font-size:14px;color:' + (bad ? '#B42318' : '#5E6673'))}>{t}</div>;
  return <>
    <div style={S(panel)}>
      <DayStrip days={m.days.map((d) => ({ ymd: d.ymd, abbr: d.abbr, num: d.num, month: d.month, full: d.full, closed: !p.hours[d.dow] }))} selected={m.days[m.rs.day].ymd} onPick={(ymd) => m.pickDay(m.days.findIndex((d) => d.ymd === ymd))} width={wide ? 84 : 60} paged={wide} pickClosed label="Choose a day" />
    </div>
    <div style={S(panel)}>
      {!m.hoursDay ? note(`We are closed on ${m.days[m.rs.day].name}s. Pick another day.`)
        : m.loading ? <div aria-busy="true" aria-label="Checking availability" style={S(`display:grid;grid-template-columns:${cols};gap:8px`)}>{Array.from({ length: 12 }, (_, i) => <div key={i} className="sk" style={S('height:44px;border-radius:14px')} />)}</div>
        : m.slotErr ? note(m.slotErr, true) : !m.slots.length ? note('No times left on this day. Try another day.')
        : <TimeGrid times={m.grid.map((min) => ({ min, ok: !!m.open.get(min) }))} selected={m.rs.time} onPick={(min) => m.pickTime(min, m.open.get(min)!)} cols={cols} current={m.days[m.rs.day].ymd === m.when.ymd ? m.when.min : null} label="Available times" />}
    </div>
  </>;
}

function Reasons({ m }: { m: M }) {
  const wide = useWide();
  return <div style={S('display:flex;flex-direction:column;gap:8px')}><span id="cx-reason" style={S('font-size:14px;font-weight:600')}>Reason (optional)</span>
    <div role="group" className="hscroll" aria-labelledby="cx-reason" style={S('display:flex;gap:8px;overflow-x:auto;flex:0 0 auto;padding-bottom:2px')}>
      {REASONS.map((r) => { const on = m.reason === r; return <button key={r} onClick={() => m.setReason(on ? null : r)} aria-pressed={on} style={S(filterChipCss(on, !wide))}>{r}</button>; })}
    </div></div>;
}

/** The buttons for where the page is up to: stacked in the computer's card, or in the phone's bottom bar. */
function Actions({ m, state, stack, home }: { m: M; state: State; stack: boolean; home: () => void }) {
  const ghost = (label: string, onClick: () => void) => <button type="button" className="ghost" onClick={onClick} style={S(OUTLINE + fit(stack))}>{label}</button>;
  if (state === 'resched') return <>
    <button onClick={m.confirmResched} disabled={m.busy} style={S(BLACK + fit(stack) + dim(m.busy))}>{m.busy ? 'Saving…' : 'Confirm new time'}</button>
    {ghost('Keep current time', m.keep)}
  </>;
  if (state === 'cancel') return <>
    <button onClick={m.confirmCancel} disabled={m.busy} style={S(DANGER + fit(stack) + dim(m.busy))}>{m.busy ? 'Cancelling…' : 'Cancel appointment'}</button>
    {ghost('Keep appointment', m.keep)}
  </>;
  if (state === 'view' && m.p.canAct) return <>
    <button onClick={m.openResched} style={S(BLACK + fit(stack))}>Reschedule</button>
    {ghost('Cancel appointment', m.openCancel)}
  </>;
  return <>
    <a href={`/b/${m.p.slug}/book`} style={S(BLACK + fit(stack) + ';text-decoration:none')}>Book again</a>
    {ghost('Back to ' + m.p.salonName, home)}
  </>;
}

function Left({ m, state }: { m: M; state: State }) {
  const { p } = m;
  const short = m.whenDay.short + ', ' + clock12(m.when.min);
  const st = publicStatus(p.status);
  if (state === 'resched') return <>
    <Title title="Pick a new time" sub={m.rs.time !== null ? m.changeLine : `Your appointment takes ${duration(m.totalDur)}.`} />
    <Picker m={m} />
  </>;
  if (state === 'cancel') return <>
    <Title title="Cancel this appointment?" sub={`${short} with ${p.staffName}, ${duration(m.totalDur)}, ${m.money(m.totalCents)}.`} />
    <div style={S(PANEL)}>
      <p style={S('margin:0;padding:14px 16px;border-radius:16px;background:#F4F5F7;font-size:14px')}>{m.cancelNote}</p>
      <Reasons m={m} />
    </div>
  </>;
  if (state === 'cancelled') return <>
    <Title title="Appointment cancelled" sub={`${short} with ${p.staffName} has been cancelled. We have emailed you a confirmation.`} />
    <div role="status" style={S('display:flex;flex-direction:column;gap:14px')}><When m={m} /></div>
  </>;
  return <>
    <Title title="Your appointment" sub={'Booking ' + p.bookingRef} chip={<Chip tone={st.tone}>{st.label}</Chip>} />
    <div style={S('display:flex;flex-direction:column;gap:14px')}>
      {!!m.notice && <Notice tone="blue">{m.notice}</Notice>}
      {!!p.forms && (
        <div style={S(`display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:20px;background:${TONE.purple.bg};color:${TONE.purple.fg}`)}>
          <div style={S('font-size:16px;font-weight:600')}>Before your visit</div>
          <p style={S('margin:0;font-size:14.5px;line-height:1.45;overflow-wrap:anywhere')}>Please complete {p.forms.names.join(' and ')}. It takes about two minutes.</p>
          <a href={p.forms.url} style={S(BLACK + ';flex:0 0 auto;align-self:flex-start;padding:0 24px;text-decoration:none')}>Complete your form</a>
        </div>
      )}
      <When m={m} />
      <Services m={m} />
      {p.canAct && <Calendar m={m} />}
      {p.canAct && <p className="only-m" style={S('margin:0;color:#5E6673;font-size:13.5px')}>{m.policyLine}</p>}
    </div>
  </>;
}

/** The computer's card: the total (or the change being made) and the buttons. */
function Card({ m, state, home }: { m: M; state: State; home: () => void }) {
  const title = state === 'resched' ? 'Your change' : state === 'cancel' ? 'Confirm cancellation' : state === 'cancelled' ? 'Book another time' : 'Your booking';
  return <>
    <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{title}</h2>
    {state === 'resched' && <CardRows>
      <CardRow label="From">{m.whenDay.short + ', ' + clock12(m.when.min)}</CardRow>
      <CardRow label="To">{m.rs.time === null ? 'Pick a time' : m.days[m.rs.day].short + ', ' + clock12(m.rs.time)}</CardRow>
    </CardRows>}
    {(state === 'view' || state === 'cancel') && <CardRows><CardRow big label={`Total, ${duration(m.totalDur)}, pay at the salon`}>{m.money(m.totalCents)}</CardRow></CardRows>}
    {state === 'view' && m.p.canAct && <p style={S('margin:0;color:#5E6673;font-size:14px')}>{m.policyLine}</p>}
    {!!m.error && <FieldError>{m.error}</FieldError>}
    <div style={S('display:flex;flex-direction:column;gap:10px')}><Actions m={m} state={state} stack home={home} /></div>
  </>;
}

/** Book again slides the page out to the left while the booking steps come in from the right, as from the salon page. */
function leaveForBooking(e: MouseEvent<HTMLDivElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as HTMLElement).closest('a[href]');
  if (!a || !/\/book(\?|$)/.test(a.getAttribute('href') ?? '')) return;
  const root = e.currentTarget;
  root.classList.add('bk-leave');
  window.setTimeout(() => root.classList.remove('bk-leave'), 1500);
}

export function ManageView(p: Props) {
  const m = useManage(p);
  const state: State = m.cancelled ? 'cancelled' : m.mode;
  const home = useRef<() => void>(() => {});
  // A step deeper slides in from the right and going back slides in from the left, like the booking steps. Nothing moves on first load.
  const trip = useRef({ state, dir: '' });
  if (trip.current.state !== state) trip.current = { state, dir: state === 'view' ? 'bk-slide-b' : 'bk-slide-f' };
  const dir = trip.current.dir;
  useEffect(() => { if (!dir) return; window.scrollTo(0, 0); document.querySelector('.acct-scroll')?.scrollTo(0, 0); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <AcctFrame slug={p.slug} salon={p.salonName} area={p.area} homeRef={home} onClickCapture={leaveForBooking}
      back={state === 'resched' || state === 'cancel' ? { onClick: m.keep, label: 'Back to your appointment' } : null}
      action={p.open && <span style={S('flex:0 0 auto;display:flex')}><span className="only-d"><OpenPill open={p.open.now} title={p.open.title} /></span><span className="only-m"><OpenPill open={p.open.now} title={p.open.title} m /></span></span>}
      bar={<>
        {!!m.error && <div style={S('flex:1 1 100%')}><FieldError>{m.error}</FieldError></div>}
        <div key={state} className={dir ? 'bk-fade' : undefined} style={S('flex:1 1 100%;display:flex;flex-wrap:wrap;gap:10px')}><Actions m={m} state={state} stack={false} home={() => home.current()} /></div>
      </>}>
      <div className="acct-cols">
        <div key={state} className={'acct-main bk-scroll ' + dir}><Left m={m} state={state} /></div>
        <aside className="acct-aside only-d" aria-label="Your booking" style={S('position:sticky;top:24px')}>
          <div key={state} className={dir ? 'enter' : undefined} style={S('box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:18px')}><Card m={m} state={state} home={() => home.current()} /></div>
        </aside>
      </div>
    </AcctFrame>
  );
}
