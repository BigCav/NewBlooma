'use client';
// Repeating an appointment that is already on the calendar: the dates it has, and adding more.
import { useState } from 'react';
import { dayInfo, fmtMin } from '@/lib/cal';
import { plural } from '@/lib/display';
import { firstName } from '@/lib/people';
import { CLOSE, FieldError, Note, RING, SwitchRow, dim } from '@/components/ui';
import { repeatBooking } from './actions';
import { H2S, PRIMARY, SECOND, type CalBk } from './calUi';
import { RepeatPick, SeriesList, useRepeat } from './RepeatPick';
import { S } from './s';
import type { useCalendar } from './useCalendar';

export function RepeatPanel({ c, cur }: { c: ReturnType<typeof useCalendar>; cur: CalBk }) {
  const [add, setAdd] = useState(!cur.seriesId);
  const [tell, setTell] = useState(true);
  // More dates carry on from the last one there is.
  const last = c.dates[c.dates.length - 1], from = last && last.dayYmd > cur.dayYmd ? last.dayYmd : cur.dayYmd;
  const r = useRepeat([{ staffId: cur.staffId, startMin: cur.start, dur: cur.end - cur.start, gaps: cur.gaps ?? [] }], from, add);
  const who = firstName(cur.client, 'the client'), n = r.ready ? r.starts.length : 0, can = n > 0 && !c.busy;
  const save = () => c.act(() => repeatBooking(cur.id, r.starts, tell && !!cur.hasEmail), who + ' booked again', () => c.setMode('view'));
  const open = (d: (typeof c.dates)[number]) => { if (d.id === cur.id) { c.backToView(); return; } if (d.dayYmd !== c.day) c.go(d.dayYmd, 'day'); c.openBooking(d.id); };
  return (<>
    <div style={S('display:flex;align-items:center;justify-content:space-between;gap:12px')}>
      <div style={S('min-width:0')}>
        <h2 style={S(H2S)}>{!add ? 'Repeat dates' : cur.seriesId ? 'Add more dates' : 'Repeat appointment'}</h2>
        <p style={S('margin:4px 0 0;color:#5E6673;font-size:14px;overflow-wrap:anywhere')}>{cur.client + ', ' + cur.services + ' with ' + firstName(c.staffName(cur.staffId), '') + '.' + (add ? (cur.seriesId ? ' The last one is ' : ' ') + dayInfo(from).short + ' at ' + fmtMin(cur.start) + '.' : '')}</p>
      </div>
      <button onClick={c.close} aria-label="Close" style={S(RING)}>{CLOSE}</button>
    </div>
    {!add && (c.dates.length ? <SeriesList dates={c.dates} at={c.seriesAt} today={c.today} onPick={open} /> : <Note>Loading the dates…</Note>)}
    {add && <RepeatPick r={r} />}
    {add && n > 0 && cur.hasEmail && <SwitchRow id="rep-tell" title={'Email ' + who + ' the dates'} sub="One email that lists all of them" on={tell} toggle={() => setTell(!tell)} last />}
    <div className="fe-b" style={S('position:sticky;bottom:-40px;margin:auto -20px -40px;padding:14px 20px 28px;background:#FFFFFF;border-top:1px solid #EEF0F3;display:flex;flex-direction:column;gap:12px')}>
      {c.hasError && <FieldError>{c.error}</FieldError>}
      <div style={S('display:flex;gap:10px')}>
        <button onClick={() => { c.setError(''); if (add && cur.seriesId) setAdd(false); else c.backToView(); }} style={S(SECOND)}>Back</button>
        {add ? <button onClick={save} disabled={!can} style={S(PRIMARY + dim(!can))}>{c.busy ? 'Booking…' : n ? 'Book ' + plural(n, 'more date') : 'Book'}</button>
          : cur.status !== 'pending' && <button onClick={() => { c.setError(''); setAdd(true); }} disabled={!c.dates.length} style={S(PRIMARY + dim(!c.dates.length))}>Add more dates</button>}
      </div>
    </div>
  </>);
}
