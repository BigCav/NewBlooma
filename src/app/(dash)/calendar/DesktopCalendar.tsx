'use client';
// 1:1 conversion of the prototype's Main.dc.html (+ PageHeader). Markup and style strings are kept as written;
// only the {{ }} holes are real data and handlers are real server actions.
import { MobileCalendar } from './MobileCalendar';
import { CalGrid } from './CalGrid';
import { DayPick } from './DayPick';
import { dayInfo, fmtMin, addDaysYmd } from '@/lib/cal';
import { S } from './pickers';
import { STEP, NoticeBar } from './calUi';
import { dollars } from '@/lib/format';
import { plural } from '@/lib/display';
import { firstName } from '@/lib/people';
import { Avatar, BLACK_ACTION, BLACK_SM, FieldError, FilterChip, Icon, Note, OUTLINE_SM, RING_SM, Stat } from '@/components/ui';
import type { useCalendar } from './useCalendar';
import type { Props } from './calUi';

const H2D = 'margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em';
const SUBD = 'margin:4px 0 0;color:#5E6673;font-size:14px;overflow-wrap:anywhere';

export function DesktopCalendar({ c, props }: { c: ReturnType<typeof useCalendar>; props: Props }) {
  const {
    blocks, bookings, day, di, error, go, hasError,
    hrsOf, notice, now, openBooking, openNew, pageTitle,
    query, services, setBf, setError, setMode, setNotice, setOpen, setQuery, setStaffSel,
    setWi, sres, staffName, staffSel, team, today, view, wkRange, wkStaff,
    openLate,
  } = c;

  const sq = query.trim();
  const dayB = bookings.filter((b) => b.dayYmd === day);
  const events = (view === 'week' ? bookings.filter((b) => b.staffId === wkStaff) : dayB).slice().sort((a, b) => a.dayYmd.localeCompare(b.dayYmd) || a.start - b.start);
  const pool = view === 'week' ? team.filter((m) => m.id === wkStaff) : staffSel === 'all' ? team : team.filter((m) => m.id === staffSel);
  const dayHrs = hrsOf(day);
  const dayClosed = view === 'day' && !dayHrs?.open;
  const subtitle = view === 'week' ? wkRange + ', ' + staffName(wkStaff) : di.full;

  let nextOpening = dayHrs?.open ? 'None left' : 'Closed';
  if (dayHrs?.open) {
    for (let t = Math.max(dayHrs.from, day === today ? Math.ceil(now / STEP) * STEP : 0); t + STEP <= dayHrs.to; t += STEP) {
      if (pool.some((m) => !dayB.some((b) => b.staffId === m.id && t < b.end && b.start < t + STEP) && !blocks.some((b) => b.staffId === m.id && b.dayYmd === day && t < b.end && b.start < t + STEP))) { nextOpening = fmtMin(t); break; }
    }
  }
  const revenue = dollars(events.reduce((a, b) => a + b.priceCents, 0));

  const stepDay = (dir: number) => go(addDaysYmd(day, dir * (view === 'week' ? 7 : 1)));
  const openWalkin = () => { if (day !== today || view !== 'day') go(today, 'day'); /* a walk-in is always for today, so show today */ setMode('walkin'); setOpen(true); setWi({ name: '', clientId: null, svc: null, pro: 'any', cat: '' }); setError(''); setNotice(''); };
  const openBlockForm = () => { setMode('block'); setOpen(true); setBf({ s: team[0]?.id ?? '', kind: 'lunch', day: day < today ? today : day, dur: 60, start: null }); setError(''); setNotice(''); };
  const hits = sres;

  return (
    <div className="only-d d-cal cal-root" style={S("flex:999 1 560px;min-width:0;box-sizing:border-box;padding:28px 32px 40px 32px;display:flex;flex-direction:column;gap:28px;background:#F4F5F7;color:#0E1116;font-family:var(--font-geist-sans),system-ui,sans-serif;font-size:14px;line-height:1.4")}>

      {/* PageHeader */}
      <header style={S("display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px;font-family:var(--font-geist-sans),system-ui,sans-serif;color:#0E1116")}>
        <div style={S('min-width:0')}>
          <h1 style={S('margin:0;font-size:34px;line-height:1.1;font-weight:600;letter-spacing:-0.03em')}>{pageTitle}</h1>
          <p style={S('margin:6px 0 0;color:#5E6673;font-size:15px')}>{subtitle}</p>
        </div>
        <div style={S('display:flex;flex-wrap:wrap;align-items:center;gap:10px')}>
          <label className="search" style={S('display:flex;align-items:center;gap:10px;height:44px;box-sizing:border-box;padding:0 16px;border-radius:999px;background:#FFFFFF;border:1px solid #E6E8EC;color:#5E6673')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5E6673" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search client, phone or service" aria-label="Search appointments" style={{ ...S('border:0;outline:none;background:transparent;font:inherit;color:#0E1116;width:210px'), padding: '1px 2px', minHeight: 0, borderRadius: 0 }} />
          </label>
          <button onClick={openNew} style={S(BLACK_ACTION)}>
            <Icon name="plus" color="#FFFFFF" />
            New appointment
          </button>
        </div>
      </header>

      {/* The message floats, so it takes no room here: a box around it would push the calendar down while it shows. */}
      {!c.open && !!notice && <NoticeBar text={notice} onDismiss={() => setNotice('')} />}
      {!c.open && hasError && <FieldError>{error}</FieldError>}

      <section aria-label="Today at a glance" style={S('display:flex;flex-wrap:wrap;gap:20px 64px')}>
        <Stat label="Appointments" value={String(events.length)} />
        <Stat label="Booked revenue" value={revenue} />
        <Stat label="Next opening" value={nextOpening} />
      </section>

      <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:20px')}>

        <section aria-label="Schedule" style={S('flex:999 1 520px;min-width:0;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;overflow:clip')}>

          <div style={S('border-bottom:1px solid #E6E8EC;padding:16px 20px;display:flex;flex-direction:column;gap:12px')}>
            <div style={S('display:flex;flex-wrap:wrap;align-items:center;gap:12px')}>
            <div style={S('display:flex;align-items:center;gap:8px;flex:1 1 340px;min-width:0')}>
              <button className="ghost" onClick={() => stepDay(-1)} aria-label={view === 'week' ? 'Previous week' : 'Previous day'} style={S(RING_SM)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0E1116" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 6 8.5 12l6 6" /></svg>
              </button>
              <button className="ghost" onClick={() => stepDay(1)} aria-label={view === 'week' ? 'Next week' : 'Next day'} style={S(RING_SM)}>
                <Icon name="next" size={18} color="#0E1116" w={1.8} />
              </button>
              <DayPick day={day} today={today} week={view === 'week'} label={view === 'week' ? wkRange : di.short} closed={(d) => !hrsOf(d)?.open} onPick={(d) => go(d)} />
              {dayClosed && <span style={S('color:#5E6673;font-size:13.5px')}>{c.closedWhy(day) !== undefined ? 'Closed' + (c.closedWhy(day) ? ': ' + c.closedWhy(day) : '') : 'Closed'}</span>}
            </div>
              <div style={S('display:flex;align-items:center;gap:8px;flex:0 0 auto;margin-left:auto')}>
              <div role="group" aria-label="Calendar view" style={S('display:flex;gap:2px;padding:3px;border-radius:999px;background:#F4F5F7')}>
              {([['day', 'Day'], ['week', 'Week']] as const).map(([v, l]) => (
                <button key={v} onClick={() => { if (v === 'week' && staffSel === 'all') setStaffSel(team[0]?.id ?? 'all'); setMode('view'); setError(''); go(day, v); }} aria-pressed={view === v}
                  style={S('height:34px;padding:0 16px;border:0;border-radius:999px;font-size:13.5px;font-weight:500;background:' + (view === v ? '#0E1116' : 'transparent') + ';color:' + (view === v ? '#FFFFFF' : '#0E1116'))}>{l}</button>
              ))}
            </div>
            <div style={S('display:flex;gap:8px')}>
              <button onClick={openWalkin} style={S(BLACK_SM)}>Walk-in</button>
              <button className="ghost" onClick={openLate} style={S(OUTLINE_SM)}>Running late</button>
              <button className="ghost" onClick={openBlockForm} style={S(OUTLINE_SM)}>Block time</button>
            </div>
              </div>
            </div>
            {team.length > 1 && <div role="group" aria-label="Filter by team member" className="hscroll tb-chips" style={S('display:flex;gap:8px;overflow-x:auto')}>
              {(view === 'week' ? [] : [{ id: 'all', label: 'Whole team' }]).concat(team.map((x) => ({ id: x.id, label: firstName(x.name, '') }))).map((ch) => {
                const on = (view === 'week' ? wkStaff : staffSel) === ch.id;
                return <FilterChip key={ch.id} on={on} onClick={() => setStaffSel(ch.id)}>{ch.label}</FilterChip>;
              })}
            </div>}
          </div>

          <CalGrid c={c} props={props} />
        </section>

        {!!sq && <aside aria-label="Search results" style={S('flex:1 1 400px;max-width:520px;min-width:0;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:22px')}>
          {!!sq && (
            <div style={S('display:flex;flex-direction:column;gap:14px')}>
              <div><h2 style={S(H2D)}>Search results</h2><p style={S(SUBD)}>{(hits ? plural(hits.length, 'appointment') : 'Searching') + ' for "' + sq + '"'}</p></div>
              {hits && hits.length === 0 && <Note>Nothing matches that yet. Try a client name, phone number, service or booking number.</Note>}
              <ul style={S('margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px')}>
                {(hits ?? []).map((h) => {
                  const f = firstName(h.staff, ''), when = dayInfo(h.dayYmd).short + ', ' + fmtMin(h.start);
                  return (
                    <li key={h.id}><button className="ghost" onClick={() => { setQuery(''); if (h.dayYmd !== day || view === 'week') go(h.dayYmd, 'day'); openBooking(h.id); }} aria-label={h.client + ', ' + h.services + ', ' + when} style={S('display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;min-height:56px;padding:8px 10px;border:0;border-radius:14px;background:transparent;text-align:left;color:#0E1116')}>
                      <Avatar name={h.client} size="md" />
                      <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>{h.client}</span><span style={S('display:block;font-size:12.5px;color:#5E6673;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>{h.services + ' with ' + f}</span></span>
                      <span style={S('flex:0 0 auto;font-size:12.5px;color:#5E6673')}>{when}</span>
                    </button></li>
                  );
                })}
              </ul>
            </div>
          )}

        </aside>}
      </div>
      {c.open && <MobileCalendar c={c} props={props} drawer />}
    </div>
  );
}
