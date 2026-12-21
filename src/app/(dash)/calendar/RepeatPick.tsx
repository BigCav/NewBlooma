'use client';
// Repeat bookings: how often and how many, every date it would book, and the list of dates of one that already repeats.
// The same pieces serve a new appointment and one already on the calendar, on the phone and in the computer's side panel.
import { useEffect, useState, type ReactNode } from 'react';
import { dayInfo, fmtMin } from '@/lib/cal';
import { plural } from '@/lib/display';
import type { Gap } from '@/lib/gaps';
import { bookingStatus } from '@/lib/status';
import { BLACK, Chip, FieldError, FilterChip, Icon, OUTLINE_SM, RING, TILE } from '@/components/ui';
import { repeatPlan, type RepeatRow, type SeriesDate } from './actions';
import { S } from './s';

/** One visit (or part of one, when its services are with different people): the first is the one its dates go by. */
export type RepeatVisit = { staffId: string; startMin: number; dur: number; gaps: Gap[] };
const EVERY = [1, 2, 3, 4, 5, 6, 8, 12], MOST = 25, WEEKS = 104;
export const everyText = (n: number) => (n === 1 ? 'Every week' : 'Every ' + n + ' weeks');
const most = (every: number) => Math.min(MOST, Math.floor(WEEKS / (every || 1)));

/** How often, how many more, and what that books. Dates are looked up again whenever the appointment itself changes. */
export function useRepeat(visits: RepeatVisit[], dayYmd: string, on: boolean) {
  const [every, setEveryN] = useState(0);
  const [more, setMore] = useState(5);
  const [got, setGot] = useState<{ key: string; rows: RepeatRow[]; error?: string } | null>(null);
  /** Dates booked at another time than usual, because the usual one was taken. */
  const [other, setOther] = useState<{ key: string; days: string[] }>({ key: '', days: [] });
  const base = JSON.stringify([visits, dayYmd, every]), key = on && every && visits.length ? JSON.stringify([base, more]) : '';
  useEffect(() => {
    if (!key) return;
    let live = true;
    const t = setTimeout(() => { repeatPlan(visits, dayYmd, every, more).catch(() => ({ rows: [], error: 'The dates could not be checked. Check your connection and try again.' })).then((r) => { if (live) setGot({ key, ...r }); }); }, 200);
    return () => { live = false; clearTimeout(t); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = got?.key === key && !!key, days = other.key === base ? other.days : [];
  const rows = got?.rows ?? [];
  const starts = ready ? rows.filter((r) => !r.why || (r.alt !== undefined && days.includes(r.dayYmd))).map((r) => ({ dayYmd: r.dayYmd, startMin: r.why ? r.alt! : r.start })) : [];
  return {
    every, more, rows, ready, starts, error: ready ? got?.error ?? '' : '',
    usesOther: (d: string) => days.includes(d),
    setEvery: (n: number) => { setEveryN(n); if (n) setMore((m) => Math.min(m, most(n))); },
    setMore: (n: number) => setMore(Math.max(1, Math.min(most(every), n))),
    toggleOther: (d: string) => setOther({ key: base, days: days.includes(d) ? days.filter((x) => x !== d) : [...days, d] }),
  };
}
export type Repeat = ReturnType<typeof useRepeat>;

const H3 = 'margin:0;font-size:15px;font-weight:600';
const ROW = 'display:flex;align-items:center;gap:12px;min-height:52px;padding:8px 0;border-bottom:1px solid #EEF0F3;font-size:15px';

/** `first`: count the appointment itself too ("6 appointments"), as when booking a new one. Otherwise it is how many more to add. */
export function RepeatPick({ r, first, off }: { r: Repeat; first?: boolean; off?: boolean }) {
  const n = r.more + (first ? 1 : 0), step = (by: number) => r.setMore(r.more + by), top = r.more >= most(r.every);
  const round = (label: string, text: string, by: number, dead: boolean) => <button type="button" aria-label={label} onClick={() => step(by)} disabled={dead} style={S(RING + ';font-size:20px;line-height:1')}>{text}</button>;
  const booked = r.starts.length, skipped = r.rows.length - booked;
  return (<>
    <h3 id="rep-every" style={S(H3)}>How often</h3>
    <div role="group" aria-labelledby="rep-every" style={S('display:flex;flex-wrap:wrap;gap:8px')}>
      {off && <FilterChip on={!r.every} phone onClick={() => r.setEvery(0)}>Does not repeat</FilterChip>}
      {EVERY.map((w) => <FilterChip key={w} on={r.every === w} phone onClick={() => r.setEvery(w)}>{everyText(w)}</FilterChip>)}
    </div>
    {r.every > 0 && (<>
      <div style={S(TILE + ';display:flex;align-items:center;gap:12px')}>
        <div style={S('flex:1 1 auto;min-width:0')}><div style={S('font-size:15px;font-weight:600')} aria-live="polite">{first ? plural(n, 'appointment') : plural(n, 'more appointment')}</div><div style={S('font-size:13px;color:#5E6673')}>{first ? 'Counting the first one' : 'After this one'}</div></div>
        {round('One fewer', '−', -1, r.more <= 1)}{round('One more', '+', 1, top)}
      </div>
      {r.error ? <FieldError>{r.error}</FieldError> : !r.rows.length && !r.ready ? <p role="status" style={S('margin:0;color:#5E6673;font-size:14px')}>Checking each date…</p> : (
        <div aria-busy={!r.ready} style={S('display:flex;flex-direction:column;transition:opacity .15s' + (r.ready ? '' : ';opacity:.5'))}>
          <div role="status" style={S('font-size:14px;color:#5E6673;padding-bottom:6px')}>{!r.ready ? 'Checking each date…' : skipped ? booked + ' of the next ' + r.rows.length + ' dates will be booked. ' + (skipped === 1 ? 'One is' : skipped + ' are') + ' not free.' : booked === 1 ? 'The next date is free.' : 'The next ' + booked + ' dates are all free.'}</div>
          {r.rows.map((x) => {
            const other = r.usesOther(x.dayYmd), ok = !x.why || other;
            return (
              <div key={x.dayYmd} style={S(ROW)}>
                <Icon name={ok ? 'tick' : 'close'} size={18} color={ok ? '#14624A' : '#B42318'} style={S('flex:0 0 auto')} />
                <span style={S('flex:1 1 auto;min-width:0')}>
                  <span style={S('display:block;font-weight:500' + (ok ? '' : ';color:#5E6673'))}>{dayInfo(x.dayYmd).short + ', ' + fmtMin(other ? x.alt! : x.start)}</span>
                  {!!x.why && <span style={S('display:block;font-size:13px;color:#5E6673')}>{other ? 'Instead of ' + fmtMin(x.start) : x.why + (x.alt === undefined ? '. Skipped' : '')}</span>}
                </span>
                {x.alt !== undefined && <button type="button" onClick={() => r.toggleOther(x.dayYmd)} style={S(OUTLINE_SM + ';flex:0 0 auto')}>{other ? 'Skip it' : 'Use ' + fmtMin(x.alt)}</button>}
              </div>
            );
          })}
        </div>
      )}
    </>)}
  </>);
}

/** The picker as a sheet over the new appointment's summary. */
export function RepeatDone({ r, onDone }: { r: Repeat; onDone: () => void }) {
  return (<>
    <RepeatPick r={r} first off />
    <div className="fe-b" style={S('position:sticky;bottom:-40px;margin:auto -20px -40px;padding:14px 20px 28px;background:#FFFFFF;border-top:1px solid #EEF0F3;display:flex')}><button type="button" onClick={onDone} style={S(BLACK)}>Done</button></div>
  </>);
}

/** Every date of an appointment that repeats. Picking one opens it. */
export function SeriesList({ dates, at, today, onPick, note }: { dates: SeriesDate[]; at: number; today: string; onPick: (d: SeriesDate) => void; note?: ReactNode }) {
  return (
    <div style={S('display:flex;flex-direction:column')}>
      {note}
      {dates.map((d, i) => {
        const st = bookingStatus(d.status), here = i === at;
        return (
          <button key={d.id} type="button" onClick={() => onPick(d)} aria-current={here ? 'true' : undefined} style={S(ROW + ';width:100%;box-sizing:border-box;border-width:0 0 1px;border-style:solid;border-color:#EEF0F3;background:transparent;font-family:inherit;text-align:left;color:#0E1116;cursor:pointer')}>
            <span style={S('flex:0 0 24px;color:#5E6673;font-size:13px')}>{i + 1}</span>
            <span style={S('flex:1 1 auto;min-width:0;font-weight:' + (here ? 600 : 400))}>{dayInfo(d.dayYmd).short + (d.dayYmd.slice(0, 4) !== today.slice(0, 4) ? ' ' + d.dayYmd.slice(0, 4) : '') + ', ' + fmtMin(d.start)}</span>
            {here ? <Chip tone="purple">This one</Chip> : <Chip tone={st.tone}>{st.label}</Chip>}
          </button>
        );
      })}
    </div>
  );
}
