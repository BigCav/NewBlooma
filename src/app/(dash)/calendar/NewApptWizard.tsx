'use client';
import { dayInfo, fmtMin } from '@/lib/cal';
import { S } from './s';
import { ServicePicker, extrasFor } from './pickers';
import { noteTone, spanText } from './calUi';
import { RepeatDone, everyText, useRepeat } from './RepeatPick';
import { BottomSheet } from '@/components/BottomSheet';
import { CLOSE, RING } from '@/components/ui';
import { gapsOf, waitsOf } from '@/lib/gaps';
import { useState } from 'react';
import { dollars } from '@/lib/format';
import { duration, plural } from '@/lib/display';
import { firstName } from '@/lib/people';
import { visible } from '@/lib/steps';
import { useSteps, StepShell, ClientStep, PeopleStep, DayTimeStep, ClientCard, DetailRows, ICONS, ico, PageFlow, CardItem, CardList, CardRow, CardRows } from './wizardUi';
import type { useCalendar } from './useCalendar';
import type { Props } from './calUi';

/** Not a step: its row in the summary opens a sheet. */
const REPEAT = 9;
const TITLES = ['Select client', 'Select services', 'Add an extra', 'Select team member', 'Select time', 'Summary'];

/** "New appointment": client, services, extras (a step of their own when a chosen service has any), team member, time, then a summary like the booking view. */
export function NewApptWizard({ c, props, onCancel }: { c: ReturnType<typeof useCalendar>; props: Props; onCancel?: () => void }) {
  const { nLone, nKept, nf, setNf, setError, error, hasError, busy, close, createNew, nLock, nFirstSvc, nPickSvc, nOffers, nSlots, nWhy, days14, offered, offers, staffName, services, team, nPlan, nOtherBusy } = c;
  const typed = nf.client.trim();
  const plan = nPlan();
  // Booking for a client picked from their profile: they are already chosen, so the first step is the services.
  const fixed = !!props.initialClientId;
  const off = fixed ? 1 : 0;
  // Started by clicking an empty time: who and when are known, so those steps are left out, unless the services turn out not to fit there.
  const tight = nKept && plan.sel.length > 0 && ['late', 'busy', 'closed'].includes(nWhy(nf.time!));
  const hasExtras = extrasFor(services, nf.services).length > 0;
  const skip = [...(hasExtras ? [] : [2]), ...(nLone || (nf.pre && nf.staff === nf.pre.staff) ? [3] : []), ...(nKept && !tight ? [4] : [])];
  const at = nf.pre ? dayInfo(nf.pre.day).short + ', ' + fmtMin(nf.pre.time) + (team.length > 1 ? ' with ' + firstName(staffName(nf.pre.staff), '') : '') : '';
  const { step, go, jump, forward, back } = useSteps(5, () => setError(''), off, skip);
  const shown = visible(TITLES, [...(fixed ? [0] : []), ...skip], step);
  const canNext = step === 0 ? !!typed : step === 1 ? plan.sel.length > 0 : step === 3 ? !!nf.staff : step === 4 ? nf.time !== null && !nWhy(nf.time) : true;
  const next = () => { if (!canNext) { setError(step === 0 ? "Add the client's name." : step === 1 ? 'Choose a service.' : step === 3 ? 'Choose a team member.' : 'Choose a time.'); return; } forward(); };
  const shut = onCancel ?? close;
  // Repeating: the same visit every few weeks, its separate bookings with other people included.
  const [pick, setPick] = useState(false);
  const start = nf.time ?? 0;
  const rep = useRepeat([{ staffId: nf.staff, startMin: start, dur: plan.dur, gaps: plan.gaps }, ...plan.others.filter((o) => o.sid).map((o) => ({ staffId: o.sid!, startMin: start + o.off, dur: o.svc.dur, gaps: gapsOf([o.svc]) }))], nf.day, step === 5 && nf.time !== null);
  const n = rep.starts.length + 1, waits = nf.time !== null ? waitsOf(start, plan.gaps) : [];

  // The side card on a computer: who, what, with whom and when, then the total. On the summary the page lists it all, so only the total stays.
  const card = (<>
    {step < 5 && (<>
      {plan.sel.length === 0 ? <p style={S('margin:0;color:var(--sub,#5E6673);font-size:14px')}>{typed ? 'No services picked yet.' : 'Start with the client.'}</p> : (
        <CardList>{plan.sel.map((v) => <CardItem key={v.id} name={v.name} sub={duration(v.dur)} price={dollars(v.priceCents)} />)}</CardList>
      )}
    </>)}
    <CardRows>
      {step < 5 && !!typed && <CardRow label="Client">{typed}</CardRow>}
      {step < 5 && !nLone && !!nf.staff && <CardRow label="With">{staffName(nf.staff)}</CardRow>}
      {step < 5 && (nf.time !== null || (!!nf.pre && nf.staff === nf.pre.staff)) && <CardRow label="When">{nf.time !== null ? dayInfo(nf.day).short + ', ' + fmtMin(nf.time) : at}</CardRow>}
      <CardRow label={'Total' + (plan.sel.length ? ', ' + duration(plan.mins) : '')} big>{dollars(plan.priceC)}</CardRow>
    </CardRows>
  </>);
  return (
    <PageFlow name="New appointment" card="This appointment">
    <StepShell card={card} step={shown.at} titles={shown.titles} onBack={back} onClose={shut} error={hasError ? error : ''}
      summary={<>{nKept && step < 3 && <div style={S('display:flex;align-items:center;gap:8px;font-size:14px;font-weight:500')}>{ico(ICONS.time)}{at}</div>}{step >= 1 && plan.sel.length > 0 ? <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px')}><span style={S('color:var(--sub,#5E6673);font-size:14px')}>{plural(plan.sel.length, 'service') + ', ' + duration(plan.mins)}</span><span style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{dollars(plan.priceC)}</span></div> : null}</>}
      actions={[step === 5 ? { label: busy ? 'Adding…' : rep.every && !rep.ready ? 'Checking dates…' : n > 1 && rep.every ? 'Add ' + n + ' appointments' : 'Add appointment', onClick: () => createNew(rep.every ? rep.starts : []), disabled: busy || (!!rep.every && !rep.ready) } : { label: 'Continue', onClick: next, grey: !canNext }]}>
      {step === 0 && <ClientStep name={nf.client} clientId={nf.clientId} recent={props.recent ?? []} onChange={(name, id) => { setNf({ ...nf, client: name, clientId: id }); setError(''); }} />}

      {step === 1 && (
        <ServicePicker extras={false} lock={nLock} services={services} selected={nf.services} initialCat={nFirstSvc?.cat} chipHeight={44} onPick={nPickSvc} note={(x) => (nf.staff && !offered(x.id, nf.staff) ? ((offers[x.id] ?? [])[0] ? 'separate booking with ' + firstName(staffName(offers[x.id][0]), '') : 'no one offers this') : '')} />
      )}

      {step === 2 && (<>
        <p style={S('margin:0 0 4px;font-size:15px;line-height:1.45;color:#5E6673')}>Optional. Pick any the client would like, or Continue to skip.</p>
        <ServicePicker onlyExtras services={services} selected={nf.services} onPick={nPickSvc} />
      </>)}

      {step === 3 && <PeopleStep team={team} selected={nf.staff} offers={nOffers} onPick={(id) => { setNf({ ...nf, staff: id, time: null }); setError(''); }} />}

      {step === 4 && !!nf.pre && tight && (() => {
        // Name the person who is actually busy: when the main team member is free, the clash is with a separate booking after them.
        const o = nOtherBusy(nf.pre.time);
        return <div role="status" style={S(noteTone('amber'))}>{o ? (o.name ? firstName(o.name, '') + ' is not free at ' + fmtMin(o.at) + ' for ' + o.svc : 'No one offers ' + o.svc + ' yet') + '. Pick another time.' : at + ' is too short for ' + duration(plan.dur) + '. Pick another time.'}</div>;
      })()}
      {step === 4 && <DayTimeStep days={days14} day={nf.day} onDay={(d) => { setNf({ ...nf, day: d, time: null }); setError(''); }} slots={nSlots} why={nWhy} time={nf.time} onTime={(t) => { setNf({ ...nf, time: t }); setError(''); }} />}

      {step === 5 && (<>
        <ClientCard name={nf.client} existing={!!nf.clientId} onChange={fixed ? undefined : () => jump(0)} />
        <DetailRows go={(to) => (to === REPEAT ? setPick(true) : jump(to))} rows={[
          { icon: ICONS.day, text: dayInfo(nf.day).full, step: 4 },
          { icon: ICONS.time, text: nf.time !== null ? spanText(nf.time, nf.time + plan.end) : '', step: 4 },
          ...(waits.length ? [{ icon: ICONS.wait, text: 'Processing ' + waits.map((w) => spanText(w.s, w.e)).join(' and ') }] : []),
          ...(nLone ? [] : [{ icon: ICONS.person, text: staffName(nf.staff), step: 3 }]),
          { icon: ICONS.repeat, text: !rep.every ? 'Does not repeat' : everyText(rep.every) + ', ' + (rep.ready && n <= rep.rows.length ? n + ' of ' + (rep.rows.length + 1) + ' dates' : plural(rep.more + 1, 'appointment')), step: REPEAT },
        ]} />
        <div style={S('display:flex;flex-direction:column;gap:12px;padding:16px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF')}>
          <div style={S('display:flex;align-items:center;justify-content:space-between')}><h3 style={S('margin:0;font-size:16px;font-weight:600;letter-spacing:-0.01em')}>Services</h3><button onClick={() => jump(1)} style={S('border:0;background:transparent;font:inherit;font-size:14px;font-weight:500;text-decoration:underline;cursor:pointer;color:#0E1116')}>Edit</button></div>
          {plan.sel.map((v) => (
            <div key={v.id} style={S('display:flex;align-items:center;gap:12px')}>
              <span style={S('flex:0 0 4px;align-self:stretch;border-radius:999px;background:#B9AEFB')} />
              <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{v.name}</span><span style={S('display:block;font-size:13px;color:var(--sub,#5E6673)')}>{duration(v.dur) + (nf.staff && !offered(v.id, nf.staff) ? ', with ' + firstName(staffName((offers[v.id] ?? [])[0] ?? ''), '') + (nf.time !== null ? ' at ' + fmtMin(nf.time + (plan.others.find((o) => o.svc.id === v.id)?.off ?? 0)) : '') : '')}</span></span>
              <span style={S('flex:0 0 auto;font-size:15px;font-weight:500')}>{dollars(v.priceCents)}</span>
            </div>
          ))}
        </div>
      </>)}
      {pick && step === 5 && (
        <BottomSheet label="Repeat" onClose={() => setPick(false)} z={7}>
          <div style={S('display:flex;align-items:center;justify-content:space-between;gap:12px')}><h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Repeat</h2><button onClick={() => setPick(false)} aria-label="Close" style={S(RING)}>{CLOSE}</button></div>
          <RepeatDone r={rep} onDone={() => setPick(false)} />
        </BottomSheet>
      )}
    </StepShell>
    </PageFlow>
  );
}
