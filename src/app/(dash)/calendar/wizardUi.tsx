'use client';
import { ICON_REPEAT, ICON_WAIT } from './VisitSheet';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { hop } from '@/lib/steps';
import { fmtMin } from '@/lib/cal';
import { findClients, recentClients, type ClientHit } from './actions';
import { S } from './s';
import { Avatar, BACK, BLACK, CLOSE, FieldError, INPUT, Icon, OUTLINE, RING, avatarCss, dim } from '@/components/ui';
import type { ReactNode } from 'react';
import { DayStrip, TimeGrid } from '@/components/DayTimePicker';

/* Pieces shared by the phone step-by-step flows (new appointment, walk-in, running late, block time, checkout). */

/** Step state. Opening a step from the summary (`jump`) sends Continue and Back straight back to the summary. */
export function useSteps(last: number, onNav: () => void, start = 0, skip: readonly number[] = []) {
  const [step, setStep] = useState(start);
  const [ret, setRet] = useState(false);
  const go = (n: number) => { onNav(); setStep(n); };
  const jump = (n: number) => { setRet(true); go(n); };
  const forward = () => { if (ret) { setRet(false); go(last); } else go(hop(step + 1, 1, last, skip)); };
  const back = () => { if (ret) { setRet(false); go(last); } else go(hop(step - 1, -1, last, skip)); };
  return { step, go, jump, forward, back };
}

/** @deprecated A person's circle is `<Avatar>` from components/ui; this is its 40px style string for the one caller that still needs it. */
export const AV = avatarCss('md');
/** A card to pick. Picked, it turns black with white text, like a picked service in the client's booking steps. Its grey second lines use
 *  var(--sub), which the card sets for both states, so they stay readable on black. */
export const ROW = (on: boolean) => 'transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease),border-color var(--t-fast) var(--ease);display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;min-height:64px;padding:8px 14px;margin-bottom:8px;border-radius:16px;font:inherit;text-align:left;cursor:pointer;border:1px solid ' + (on ? '#0E1116' : '#E6E8EC') + ';background:' + (on ? '#0E1116' : '#FFFFFF') + ';color:' + (on ? '#FFFFFF' : '#0E1116') + ';--sub:' + (on ? '#C9CED6' : '#5E6673');
/** A selected card in the customer checkout: solid black with white text, like a picked date. */
export const ROW_ON = ROW(true);
export const TICK_ON = <span aria-hidden="true" style={S('flex:0 0 22px;width:22px;height:22px;border-radius:999px;background:#FFFFFF;display:flex;align-items:center;justify-content:center')}><Icon name="tick" size={12} color="#0E1116" w={3} /></span>;
/** The tick on a picked card, which is black: a white circle with a black tick. */
export const TICK = TICK_ON;
export const ico = (children: React.ReactNode) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5E6673" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={S('flex:0 0 auto')} aria-hidden="true">{children}</svg>;
export const ICONS = {
  day: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  time: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  person: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.6-3.4 3.3-5 7-5s6.4 1.6 7 5" /></>,
  tag: <><path d="M4 4h7l9 9-7 7-9-9z" /><circle cx="8.5" cy="8.5" r="1.2" /></>,
  repeat: ICON_REPEAT,
  wait: ICON_WAIT,
  scissors: <><circle cx="6" cy="7" r="2.5" /><circle cx="6" cy="17" r="2.5" /><path d="M8 8.5 20 18M8 15.5 20 6" /></>,
};

export type StepAction = { label: string; onClick: () => void; secondary?: boolean; disabled?: boolean; grey?: boolean };

export { PageFlow, usePage, CardRow, CardItem, CardList, CardRows } from '@/components/PageFlow';
import { usePage } from '@/components/PageFlow';

/** Header with back, close and progress; a scrolling body; and a bottom bar pinned to the foot of the page. */
export function StepShell({ step, titles, onBack, onClose, error, summary, actions, children, plain, bar, headerExtra, topOnStep, keepFirst, card }: {
  /** The first step keeps the scroll its content set before the first paint (a list opening on a chosen item). */
  keepFirst?: boolean;
  /** On a computer page: what is chosen so far, shown in the side card above the button. Without it the card shows `summary`. */
  card?: ReactNode;
  topOnStep?: boolean; headerExtra?: React.ReactNode; bar?: React.ReactNode; plain?: boolean; step: number; titles: string[]; onBack: () => void; onClose: () => void; error?: string; summary?: React.ReactNode; actions: StepAction[]; children: React.ReactNode;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  // Every wizard, customer or salon, slides one step the same way: the title and the body together, once per step. The direction is fixed when the
  // step changes and kept while you stay on it, so tapping inside a step never replays it.
  const trip = useRef({ step, dir: '' });
  if (trip.current.step !== step) trip.current = { step, dir: step < trip.current.step ? 'bk-slide-b' : 'bk-slide-f' };
  const dir = trip.current.dir;
  // Each new step opens at the top of its body: set before the first paint, and again on the next frame in case the new content settles late.
  const firstRun = useRef(true);
  useLayoutEffect(() => {
    const skip = firstRun.current && keepFirst;
    firstRun.current = false;
    if (!topOnStep || skip) return;
    const el = bodyRef.current; if (el) el.scrollTop = 0;
    const id = requestAnimationFrame(() => { if (bodyRef.current) bodyRef.current.scrollTop = 0; });
    return () => cancelAnimationFrame(id);
  }, [step, topOnStep]);
  // A new error sits at the end of the step's body, which on a phone can be below the fold. Scroll it into view so Continue never looks dead.
  const errRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (error) errRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [error]);
  const pg = usePage();
  if (pg) {
    const buttons = bar ?? actions.map((a) => <button key={a.label} onClick={a.onClick} disabled={a.disabled} style={S((a.secondary ? OUTLINE : BLACK) + ';flex:0 0 auto;width:100%' + (a.grey ? ';background:#E6E8EC;color:#8A93A0;cursor:default' : dim(!!a.disabled)))}>{a.label}</button>);
    return (
      <div className="ss-page" style={S('width:100%;max-width:1100px;margin:0 auto;box-sizing:border-box;padding:32px 32px 64px;display:flex;flex-direction:column;gap:28px')}>
        <header style={S('display:flex;align-items:center;justify-content:space-between;gap:16px')}>
          <div style={S('display:flex;align-items:center;gap:14px;min-width:0')}>
            <button type="button" className="ghost" onClick={step > 0 || plain ? onBack : onClose} aria-label={step > 0 || plain ? 'Back' : 'Close ' + pg.name.toLowerCase()} style={S(RING)}>{BACK}</button>
            <div style={S('min-width:0')}>
              <div style={S('font-size:24px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;overflow-wrap:anywhere')}>{pg.name}</div>
              {pg.sub != null && pg.sub !== '' && <div style={S('margin-top:3px;font-size:14px;color:var(--sub,#5E6673);overflow-wrap:anywhere')}>{pg.sub}</div>}
            </div>
          </div>
          <div style={S('flex:0 0 auto;display:flex;align-items:center;gap:10px')}>{headerExtra}<button type="button" className="ghost" onClick={onClose} aria-label="Close" style={S(RING)}>{CLOSE}</button></div>
        </header>
        {!plain && (
          <nav aria-label="Steps" style={S('display:flex;flex-direction:column;gap:10px')}>
            <div aria-hidden="true" style={S('display:flex;gap:6px')}>{titles.map((t, i) => <span key={t} style={S('flex:1 1 0;height:4px;border-radius:999px;transition:background-color var(--t-base) var(--ease);background:' + (i <= step ? '#0E1116' : '#E6E8EC'))} />)}</div>
            <div style={S('font-size:13px;color:var(--sub,#5E6673)')}>Step {step + 1} of {titles.length}</div>
          </nav>
        )}
        <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px')}>
          <div key={step} className={'step-body ' + dir} style={S('flex:999 1 400px;min-width:0;display:flex;flex-direction:column;gap:20px')}>
            <h1 style={S('margin:0;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>{titles[step]}</h1>
            <div style={S('display:flex;flex-direction:column;gap:14px')}>{children}</div>
            {error ? <FieldError>{error}</FieldError> : null}
          </div>
          <aside aria-label={pg.card} style={S('flex:1 1 320px;max-width:380px;min-width:0;position:sticky;top:24px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:18px')}>
            <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{pg.card}</h2>
            {card ?? summary}
            <div style={S('display:flex;flex-direction:column;gap:10px')}>{buttons}</div>
          </aside>
        </div>
      </div>
    );
  }
  return (
    <div style={S('display:flex;flex-direction:column;flex:1 1 auto;min-height:0;margin:0 -20px -40px')}>
      <div className="fe-t" style={S('flex:0 0 auto;padding:0 20px 14px')}>
        <div style={S('display:flex;align-items:center;gap:12px;min-height:44px')}>
          {(step > 0 || plain) && <button onClick={onBack} aria-label="Back" style={S(RING)}>{BACK}</button>}
          <div style={S('flex:1 1 auto;min-width:0;font-size:13px;color:var(--sub,#5E6673)')}>{plain ? '' : 'Step ' + (step + 1) + ' of ' + titles.length}</div>
          {headerExtra}
          <button onClick={onClose} aria-label="Close" style={S(RING)}>{CLOSE}</button>
        </div>
        {!plain && <div aria-hidden="true" style={S('display:flex;gap:6px;margin-top:12px')}>{titles.map((t, i) => <span key={t} style={S('flex:1 1 0;height:4px;border-radius:999px;background:' + (i <= step ? '#0E1116' : '#E6E8EC'))} />)}</div>}
        <h2 key={step} className={dir} style={S('margin:16px 0 0;font-size:26px;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>{titles[step]}</h2>
      </div>
      <div key={step} ref={bodyRef} className={'step-body ' + dir} style={S('flex:1 1 0;min-height:0;overflow-y:auto;overflow-anchor:none;padding:4px 20px 16px;display:flex;flex-direction:column;gap:14px')}>
        {children}
        {error ? <div ref={errRef}><FieldError>{error}</FieldError></div> : null}
      </div>
      <div className="fe-b" style={S('flex:0 0 auto;padding:14px 20px 28px;background:#FFFFFF;border-top:1px solid #EEF0F3;display:flex;flex-direction:column;gap:12px')}>
        {summary}
        {bar}
        {!bar && actions.map((a) => <button key={a.label} onClick={a.onClick} disabled={a.disabled} style={S((a.secondary ? OUTLINE : BLACK) + ';flex:0 0 auto;width:100%;height:52px' + (a.grey ? ';background:#E6E8EC;color:#8A93A0;cursor:default' : dim(!!a.disabled)))}>{a.label}</button>)}
      </div>
    </div>
  );
}

/** Existing clients matching the search, in the same avatar rows as the recent list. */
function Matches({ query, pickedId, onPick }: { query: string; pickedId: string | null; onPick: (h: ClientHit) => void }) {
  const [hits, setHits] = useState<ClientHit[]>([]);
  const [doneFor, setDoneFor] = useState('');
  const q = query.trim();
  useEffect(() => {
    if (!q || pickedId) { setHits([]); return; }
    let live = true;
    const t = setTimeout(() => { findClients(q).then((r) => { if (live) { setHits(r); setDoneFor(q); } }).catch(() => { if (live) { setHits([]); setDoneFor(q); } }); }, 150);
    return () => { live = false; clearTimeout(t); };
  }, [q, pickedId]);
  if (!q || pickedId) return null;
  if (!hits.length) return doneFor !== q ? null : <div style={S('font-size:13px;color:var(--sub,#5E6673)')}>No existing client with that name. Tap Continue to add {q} as a new client.</div>;
  return (
    <div role="listbox" aria-label="Matching clients" style={S('display:flex;flex-direction:column')}>
      {hits.map((h) => (
        <button key={h.id} role="option" aria-selected="false" onClick={() => onPick(h)} style={S(ROW(false))}>
          <Avatar name={h.name} size="lg" />
          <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{h.name}</span>{!!h.sub && <span style={S('display:block;font-size:13px;color:var(--sub,#5E6673);overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>{h.sub}</span>}</span>
        </button>
      ))}
    </div>
  );
}

type Recent = { id: string; name: string; phone?: string };
let recentCache: { at: number; list: Recent[] } | null = null;

const rowBody = (name: string, phone: string | undefined, tick: boolean) => (<>
  <Avatar name={name} size="lg" />
  <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{name}</span>{!!phone && <span style={S('display:block;font-size:13px;color:var(--sub,#5E6673);overflow:hidden;text-overflow:ellipsis;white-space:nowrap')}>{phone}</span>}</span>
  {tick && TICK}
</>);

/** Search box, matches and recent clients. Picking selects that client alone; it never moves on by itself and never opens the keyboard. */
export function ClientStep({ name, clientId, recent, onChange }: { name: string; clientId: string | null; recent: Recent[]; onChange: (name: string, id: string | null) => void }) {
  const typed = name.trim();
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [fetched, setFetched] = useState<Recent[]>(() => (recentCache && Date.now() - recentCache.at < 60000 ? recentCache.list : []));
  // Pickers that were not handed a recent list fetch their own, so every client search looks the same.
  useEffect(() => {
    if (recent.length || fetched.length) return;
    let live = true;
    recentClients().then((l) => { recentCache = { at: Date.now(), list: l }; if (live) setFetched(l); }).catch(() => {});
    return () => { live = false; };
  }, [recent.length, fetched.length]);
  const list = (recent.length ? recent : fetched).slice(0, 7);
  const pick = (id: string, n: string, phone?: string) => { if (phone) setPhones((p) => ({ ...p, [id]: phone })); onChange(n, id); };
  return (<>
    <div style={S('position:relative')}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8A93A0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={S('position:absolute;left:16px;top:15px')} aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>
      <input type="text" aria-label="Client" value={name} onChange={(e) => onChange(e.target.value, null)} placeholder="Search or type a client name" style={S(INPUT + ';padding:0 14px 0 42px')} />
    </div>
    {clientId ? (
      <button onClick={() => onChange('', null)} aria-pressed="true" style={S(ROW(true))}>{rowBody(name, phones[clientId] ?? list.find((r) => r.id === clientId)?.phone, true)}</button>
    ) : (<>
      <Matches query={name} pickedId={clientId} onPick={(h) => pick(h.id, h.name, h.sub)} />
      {!typed && list.length > 0 && (<>
        <h3 style={S('margin:6px 0 0;font-size:15px;font-weight:600')}>Recent clients</h3>
        <div style={S('display:flex;flex-direction:column')}>
          {list.map((r) => (
            <button key={r.id} onClick={() => pick(r.id, r.name, r.phone)} aria-pressed="false" style={S(ROW(false))}>{rowBody(r.name, r.phone, false)}</button>
          ))}
        </div>
      </>)}
    </>)}
  </>);
}

/** Team members as separate cards. `any` adds a "First available" card. */
export function PeopleStep({ team, selected, onPick, offers, any, solid, many, noOne }: { team: { id: string; name: string; role?: string; photo?: string | null }[]; selected: string; onPick: (id: string) => void; offers?: (id: string) => boolean; any?: boolean; solid?: boolean; many?: boolean; noOne?: boolean }) {
  const list: { id: string; name: string; role?: string; photo?: string | null }[] = [...(any ? [{ id: 'any', name: 'First available team member', role: 'Whoever is free first' }] : []), ...team];
  return (
    <div role="group" aria-label="Team member" style={S('display:flex;flex-direction:column')}>
      {list.map((m) => {
        const off = m.id === 'any' ? !!noOne : !!offers && !offers(m.id), on = selected === m.id && !off;
        return (
          <button key={m.id} disabled={off} aria-pressed={on} onClick={() => onPick(on && m.id !== 'any' ? '' : m.id)} style={S((solid && on ? ROW_ON : ROW(on)) + (off ? ';opacity:0.55;cursor:default;background:#FAFAFB' : ''))}>
            {m.id === 'any'
              ? <Avatar name="" size="lg" icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3A2BB5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6M18.5 14.8c1.6.8 2.6 2.4 3 5.2" /></svg>} />
              : <Avatar name={m.name} photo={m.photo} size="lg" />}
            <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{m.name}</span><span style={S('display:block;font-size:13px;color:var(--sub,#5E6673)')}>{off ? (m.id === 'any' ? 'Nobody can do all of these in one visit' : many ? 'Does not offer one or more of the selected services' : 'Does not offer this service') : m.role || 'Team member'}</span></span>
            {on && TICK}
          </button>
        );
      })}
    </div>
  );
}

/** Choices as big squares, two across and going down. */
export function Tiles<T extends string | number>({ options, value, onPick, label }: { options: readonly (readonly [T, string])[]; value: T | null; onPick: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} style={S('display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px')}>
      {options.map(([v, l]) => {
        const on = value === v;
        return (
          <button key={String(v)} onClick={() => onPick(v)} aria-pressed={on} style={S('position:relative;aspect-ratio:1.15;box-sizing:border-box;padding:14px;border-radius:16px;display:flex;align-items:flex-end;text-align:left;font:inherit;font-size:20px;font-weight:600;letter-spacing:-0.02em;cursor:pointer;transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease);border:1px solid ' + (on ? '#0E1116' : '#E6E8EC') + ';background:' + (on ? '#0E1116' : '#FFFFFF') + ';color:' + (on ? '#FFFFFF' : '#0E1116'))}>
            <span style={S('overflow-wrap:anywhere')}>{l}</span>
            {on && <span style={S('position:absolute;top:12px;right:12px;display:flex')}>{TICK}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** A day strip and the times under it. */
export function DayTimeStep({ days, day, onDay, slots, why, time, onTime }: {
  days: { ymd: string; abbr: string; num: string | number; month: string; full: string; closed: boolean }[]; day: string; onDay: (ymd: string) => void; slots: number[]; why: (t: number) => string; time: number | null; onTime: (t: number) => void;
}) {
  return (<>
    <DayStrip days={days} selected={day} onPick={onDay} />
    <TimeGrid times={slots.map((min) => ({ min, ok: !why(min) }))} selected={time} onPick={onTime} cols="repeat(3,minmax(0,1fr))" />
    {!slots.length && <div style={S('font-size:14px;color:var(--sub,#5E6673)')}>No times to show for this day.</div>}
  </>);
}

/** A client card with a Change button, as at the top of each summary. */
/** The client on a summary. Without `onChange` there is no Change button (the client was fixed by where the booking started). */
export function ClientCard({ name, existing, onChange }: { name: string; existing: boolean; onChange?: () => void }) {
  return (
    <div style={S('display:flex;align-items:center;gap:14px;padding:16px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF')}>
      <Avatar name={name.trim()} size="xl" />
      <div style={S('flex:1 1 auto;min-width:0')}>
        <div style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em;line-height:1.2;overflow-wrap:anywhere')}>{name.trim()}</div>
        <div style={S('margin-top:2px;font-size:13px;color:var(--sub,#5E6673)')}>{existing ? 'Existing client' : 'New client'}</div>
      </div>
      {onChange && <button onClick={onChange} style={S('flex:0 0 auto;height:36px;padding:0 14px;border:1px solid #E6E8EC;border-radius:999px;background:#FFFFFF;font:inherit;font-size:13px;font-weight:500;cursor:pointer')}>Change</button>}
    </div>
  );
}

/** Rows of detail; a row with `step` is tappable and jumps back to that step. */
export function DetailRows({ rows, go }: { rows: { icon: React.ReactNode; text: string; step?: number }[]; go: (n: number) => void }) {
  const row = 'display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;padding:14px 0;border:0;background:transparent;font:inherit;font-size:15px;text-align:left;color:#0E1116';
  return (
    <div className="sum-rows" style={S('padding:2px 16px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF')}>
      {rows.map((r) => {
        const inner = <>{ico(r.icon)}<span style={S('min-width:0;overflow-wrap:anywhere')}>{r.text}</span>{r.step !== undefined && <Icon name="next" color="#8A93A0" style={S('flex:0 0 auto;margin-left:auto')} />}</>;
        return r.step !== undefined ? <button key={r.text + r.step} onClick={() => go(r.step!)} style={S(row + ';cursor:pointer')}>{inner}</button> : <div key={r.text} style={S(row)}>{inner}</div>;
      })}
    </div>
  );
}
