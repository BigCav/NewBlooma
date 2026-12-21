'use client';
import { ConfirmBox } from '@/components/ConfirmBox';
import Link from 'next/link';
import { useState, useTransition, type ReactNode } from 'react';
import { phoneInput } from '@/lib/phone';
import { decimalInput } from '@/lib/numeric';
import { S } from '../calendar/pickers';
import { addClosedPeriod, removeClosedPeriod } from './actions';
import { BACK, BAR, BLACK, CARD, FIELD_IN, Field, FieldError, Icon, Notice, OUTLINE, PAGE, RING, ScreenHeader, Switch, SwitchRow, TIME_INPUT, dim } from '@/components/ui';
import { dayInfo } from '@/lib/cal';
import { PickSheet, SettingRow } from './forms/FormPage';
import { DAY_FULL, GROUPS, SECTIONS, type Values } from './shared';
import { PhotosSection } from './PhotosSection';
import type { SettingsCtl } from './SettingsView';
import { PageFlow, usePage } from '@/components/PageFlow';

const TIME = S(TIME_INPUT);
/** "Tue 3 Nov", with the year only when it is not this year. */
const dayText = (d: string) => dayInfo(d).short + (d.slice(0, 4) === String(new Date().getFullYear()) ? '' : ' ' + d.slice(0, 4));
const H3 = 'margin:6px 0 0;font-size:16px;font-weight:600;letter-spacing:-0.01em';
const NOTE = 'margin:0;font-size:13px;color:#5E6673;overflow-wrap:anywhere';

function Text({ id, label, c, k, type, mode, ph }: { id: string; label: string; c: SettingsCtl; k: 'bizName' | 'bizPhone' | 'bizEmail' | 'bizAddress' | 'slug' | 'tax'; type: string; mode?: string; ph: string }) {
  return (
    <Field label={label} htmlFor={id}>
      <input id={id} type={type} inputMode={mode as never} value={c.v[k]} placeholder={ph} style={FIELD_IN}
        onChange={(e) => c.set(k, k === 'bizPhone' ? phoneInput(e.target.value) : k === 'slug' ? e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') : k === 'tax' ? decimalInput(e.target.value) : e.target.value)} />
    </Field>
  );
}

/** Holidays and other days the salon is shut. These save straight away, separately from the Save button. */
function Closed({ c }: { c: SettingsCtl }) {
  const [from, setFrom] = useState(''), [to, setTo] = useState(''), [why, setWhy] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, startT] = useTransition();
  const [ask, setAsk] = useState<string | null>(null);
  const add = () => startT(async () => {
    const r = await addClosedPeriod(from, to, why);
    if (r.error) { setMsg({ ok: false, text: r.error }); return; }
    c.setClosed([...c.closed, { id: r.id!, from, to: to || from, reason: why.trim().slice(0, 80) }].sort((a, b) => a.from.localeCompare(b.from)));
    setFrom(''); setTo(''); setWhy('');
    setMsg({ ok: true, text: r.affected ? `Added. ${r.affected} appointment${r.affected === 1 ? ' is' : 's are'} already booked on those days and stay on your calendar. Move or cancel ${r.affected === 1 ? 'it' : 'them'}.` : 'Added. Clients can no longer book those days.' });
  });
  const remove = (id: string) => startT(async () => {
    const r = await removeClosedPeriod(id);
    if (r.error) { setMsg({ ok: false, text: r.error }); return; }
    c.setClosed(c.closed.filter((x) => x.id !== id)); setMsg({ ok: true, text: 'Removed. Those days follow your weekly hours again.' });
  });
  return (<>
    <div><h3 style={S(H3)}>Closed dates</h3><p style={S('margin:2px 0 0;' + NOTE)}>Holidays and other days you are shut, even though the weekly hours say open. Nothing is offered online on these days.</p></div>
    {(() => { const x = c.closed.find((y) => y.id === ask); return x ? <ConfirmBox label="Confirm removal" title={'Open ' + (x.from === x.to ? dayText(x.from) : dayText(x.from) + ' to ' + dayText(x.to)) + ' again?'} body="Those days follow your weekly hours again." action="Remove closed dates" keep="Keep closed dates" onAction={() => { setAsk(null); remove(x.id); }} onKeep={() => setAsk(null)} busy={busy} /> : null; })()}
    {c.closed.map((x) => (
      <div key={x.id} style={S('display:flex;align-items:center;gap:12px;box-sizing:border-box;padding:14px 16px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF')}>
        <div style={S('flex:1 1 auto;min-width:0')}>
          <div style={S('font-size:15px;font-weight:600')}>{x.from === x.to ? dayText(x.from) : dayText(x.from) + ' to ' + dayText(x.to)}</div>
          {x.reason && <div style={S('font-size:13px;color:#5E6673;overflow-wrap:anywhere')}>{x.reason}</div>}
        </div>
        <button onClick={() => setAsk(x.id)} disabled={busy} aria-label={'Remove closed dates ' + dayText(x.from)} className="ghost" style={S('flex:0 0 auto;height:40px;padding:0 16px;border:1px solid #E6E8EC;border-radius:999px;background:#FFFFFF;color:#B42318;font:inherit;font-size:13px;font-weight:500;cursor:pointer' + dim(busy))}>Remove</button>
      </div>
    ))}
    {c.closed.length === 0 && <p style={S(NOTE)}>No closed dates coming up.</p>}
    <section aria-label="Add closed dates" style={S('box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:14px;display:flex;flex-direction:column;gap:10px')}>
      <Field label="First day" htmlFor="cd-from"><input id="cd-from" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setMsg(null); }} style={FIELD_IN} /></Field>
      <Field label="Last day (optional)" htmlFor="cd-to"><input id="cd-to" type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setMsg(null); }} style={FIELD_IN} /></Field>
      <Field label="Reason (optional)" htmlFor="cd-why"><input id="cd-why" type="text" maxLength={80} value={why} onChange={(e) => { setWhy(e.target.value); setMsg(null); }} placeholder="For example, Christmas" style={FIELD_IN} /></Field>
      {msg && (msg.ok ? <Notice>{msg.text}</Notice> : <FieldError>{msg.text}</FieldError>)}
      <button onClick={add} disabled={busy || !from} className="ghost" style={S(OUTLINE + ';flex:0 0 auto' + dim(busy || !from))}>{busy ? 'Adding…' : 'Add closed dates'}</button>
    </section>
  </>);
}

type Pick = null | 'window' | 'notice' | 'confirm' | 'cancel' | 'tipDefault';
const PICK_TITLE: Record<string, string> = { window: 'Clients can book up to', notice: 'Minimum notice', confirm: 'Confirm bookings', cancel: 'Free cancellation until', tipDefault: 'Suggested tip' };
const nameOf = (k: string, v: string) => GROUPS[k].find((o) => o[0] === v)?.[1] ?? '';

/** One settings section as its own page (a full page on the phone, the right-hand drawer on a computer): cards of fields, rows and switches, and a Save bar. */
export function SectionPage({ c }: { c: SettingsCtl }) {
  const cur = SECTIONS.find((x) => x.id === c.section)!;
  const v: Values = c.v, s = c.section;
  const [pick, setPick] = useState<Pick>(null);
  const key = pick as keyof Values;
  const showBar = s !== 'appearance' && s !== 'photos';
  const fields = (<>
        {s === 'business' && (<>
          <Text id="st-name" label="Business name" c={c} k="bizName" type="text" ph="Your business name" />
          <Text id="st-phone" label="Phone" c={c} k="bizPhone" type="tel" mode="tel" ph="+64 21 000 0000" />
          <Text id="st-email" label="Email" c={c} k="bizEmail" type="email" ph="hello@example.com" />
          <Text id="st-address" label="Address" c={c} k="bizAddress" type="text" ph="Street, city" />
          <Text id="st-slug" label="Booking page address" c={c} k="slug" type="text" ph="your-salon" />
          <p style={S(NOTE)}>Clients book at /b/{v.slug || 'your-salon'}. If you change it, links you already shared stop working.</p>
        </>)}

        {s === 'hours' && (<>
          <section style={S(CARD)} aria-label="Weekly hours">
            {v.hours.map((r, i) => (
              <div key={i} style={S('display:flex;flex-direction:column;gap:10px;padding:14px 0;border-bottom:' + (i === 6 ? '0' : '1px solid #EEF0F3'))}>
                <div style={S('display:flex;align-items:center;justify-content:space-between;gap:12px')}>
                  <div><div style={S('font-size:15px;font-weight:600')}>{DAY_FULL[i]}</div>{!r.open && <div style={S('font-size:13px;color:#5E6673')}>Closed</div>}</div>
                  <Switch on={r.open} label={DAY_FULL[i] + ' open'} onToggle={() => c.setHour(i, 'open', !r.open)} />
                </div>
                {r.open && (
                  <div style={S('display:flex;align-items:center;gap:8px')}>
                    <input type="time" aria-label={DAY_FULL[i] + ' opens'} value={r.from} onChange={(e) => c.setHour(i, 'from', e.target.value)} style={TIME} />
                    <span style={S('flex:0 0 auto;color:#5E6673;font-size:13px')}>to</span>
                    <input type="time" aria-label={DAY_FULL[i] + ' closes'} value={r.to} onChange={(e) => c.setHour(i, 'to', e.target.value)} style={TIME} />
                  </div>
                )}
              </div>
            ))}
          </section>
          <Closed c={c} />
        </>)}

        {s === 'photos' && <PhotosSection initial={c.photos} />}

        {s === 'booking' && (<>
          <section style={S(CARD)}><SwitchRow id="st-online" title="Accept online bookings" sub="Clients can book services you have set to bookable online." on={v.online} toggle={() => c.set('online', !v.online)} last /></section>
          <section style={S(CARD)} aria-label="Booking rules">
            <SettingRow label="Book up to" value={nameOf('window', v.window)} onClick={() => setPick('window')} />
            <SettingRow label="Minimum notice" value={nameOf('notice', v.notice)} onClick={() => setPick('notice')} />
            <SettingRow label="Confirm bookings" value={nameOf('confirm', v.confirm)} onClick={() => setPick('confirm')} />
            <SettingRow label="Free cancellation" value={nameOf('cancel', v.cancel)} onClick={() => setPick('cancel')} last />
          </section>
        </>)}

        {s === 'payments' && (<>
          <section style={S(CARD)} aria-label="Payment methods">
            <SwitchRow id="st-card" title="Card payments" on={v.card} toggle={() => c.set('card', !v.card)} />
            <SwitchRow id="st-cash" title="Cash" on={v.cash} toggle={() => c.set('cash', !v.cash)} />
            <SwitchRow id="st-gift" title="Gift cards" on={v.gift} toggle={() => c.set('gift', !v.gift)} last />
          </section>
          <section style={S(CARD)} aria-label="Tips">
            <SwitchRow id="st-tips" title="Ask for a tip at checkout" sub="Show tip options when you take payment." on={v.tips} toggle={() => c.set('tips', !v.tips)} />
            <SettingRow label="Suggested tip" value={nameOf('tipDefault', v.tipDefault)} onClick={() => setPick('tipDefault')} last />
          </section>
          <Text id="st-tax" label="GST rate (%)" c={c} k="tax" type="text" mode="decimal" ph="0" />
          <Link href="/settings/windcave" aria-label="Windcave card setup and GST mode" style={S('display:flex;align-items:center;gap:12px;box-sizing:border-box;min-height:64px;padding:12px 18px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF;text-decoration:none;color:#0E1116')}>
            <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600')}>Windcave card setup</span><span style={S('display:block;margin-top:2px;font-size:13px;color:#5E6673')}>Card keys, terminal and GST mode</span></span>
            <Icon name="next" color="#8A93A0" decorative />
          </Link>
        </>)}

        {s === 'notifications' && (
          <section style={S(CARD)} aria-label="Notifications">
            <SwitchRow id="st-confirmEmail" title="Booking confirmation emails" sub="Sent to clients as soon as they book." on={v.confirmEmail} toggle={() => c.set('confirmEmail', !v.confirmEmail)} />
            <SwitchRow id="st-remind24" title="Reminder 24 hours before" sub="Email reminder for the day before." on={v.remind24} toggle={() => c.set('remind24', !v.remind24)} />
            <SwitchRow id="st-remind2" title="Reminder 2 hours before" sub="A short text reminder on the day." on={v.remind2} toggle={() => c.set('remind2', !v.remind2)} />
            <SwitchRow id="st-newBooking" title="Tell me about new online bookings" on={v.newBooking} toggle={() => c.set('newBooking', !v.newBooking)} />
            <SwitchRow id="st-cancelled" title="Tell me about cancellations and changes" on={v.cancelled} toggle={() => c.set('cancelled', !v.cancelled)} last />
          </section>
        )}

  </>);
  const saveButtons = (
    <div style={S('display:flex;gap:10px')}>
      {c.dirty && <button type="button" className="ghost" onClick={c.discard} style={S(OUTLINE)}>Discard</button>}
      <button type="button" onClick={c.save} disabled={!c.dirty || c.busy} style={S(BLACK + ';flex:2 1 0' + (c.dirty ? '' : ';background:#EEF0F3;color:#5E6673;cursor:default') + dim(c.busy))}>{c.busy ? 'Saving…' : c.dirty ? 'Save changes' : 'Saved'}</button>
    </div>
  );
  const picker = (<>
      {pick && <PickSheet title={PICK_TITLE[pick]} options={GROUPS[pick].map(([id, label]) => ({ id, label }))} values={[String(v[key])]} onPick={(id) => c.set(key, id as never)} onClose={() => setPick(null)} />}
  </>);
  return (
    <div role="dialog" data-layer="right" aria-label={cur.label} style={S(PAGE)}>
      <PageFlow name={cur.label} card="Settings" sub={cur.desc}>
        <Layout c={c} fields={fields} saveButtons={saveButtons} showBar={showBar} picker={picker} />
      </PageFlow>
    </div>
  );
}

/** A phone shows the section as its own page with the Save bar at the foot. A computer shows it like the client's account page: the
 *  section's cards on the left, and a white card on the right listing every section, with Save under it. */
function Layout({ c, fields, saveButtons, showBar, picker }: { c: SettingsCtl; fields: ReactNode; saveButtons: ReactNode; showBar: boolean; picker: ReactNode }) {
  const cur = SECTIONS.find((x) => x.id === c.section)!;
  const pg = usePage();
  const [moved, setMoved] = useState(false);
  if (!pg) return (<>
    <ScreenHeader title={cur.label} sub={cur.desc} onBack={c.close} />
    <main className="page" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:16px 20px 24px;display:flex;flex-direction:column;gap:14px')}>
      {fields}
    </main>
    {showBar && (
      <div className="fe-b" style={S(BAR)}>
        {!!c.error && <FieldError>{c.error}</FieldError>}
        {saveButtons}
      </div>
    )}
    {picker}
  </>);
  const row = 'display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;min-height:48px;padding:10px 14px;border:0;border-radius:14px;font:inherit;font-size:14.5px;text-align:left;text-decoration:none;color:#0E1116;cursor:pointer';
  return (<>
    <div style={S('flex:1 1 0;min-height:0;overflow-y:auto')}>
      <div className="ss-page" style={S('width:100%;max-width:1100px;margin:0 auto;box-sizing:border-box;padding:32px 32px 64px;display:flex;flex-direction:column;gap:28px')}>
        <header style={S('display:flex;align-items:center;gap:14px;min-width:0')}>
          <button type="button" className="ghost" onClick={c.close} aria-label="Back to settings" style={S(RING)}>{BACK}</button>
          <div style={S('min-width:0')}>
            <h1 style={S('margin:0;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>{cur.label}</h1>
            <p style={S('margin:4px 0 0;font-size:15px;color:#5E6673')}>{cur.desc}</p>
          </div>
        </header>
        <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px')}>
          <div key={c.section} className={moved ? 'tab-in' : undefined} style={S('flex:999 1 400px;min-width:0;display:flex;flex-direction:column;gap:14px')}>{fields}</div>
          <aside aria-label="Settings" style={S('flex:1 1 300px;max-width:360px;min-width:0;position:sticky;top:24px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:16px;display:flex;flex-direction:column;gap:12px')}>
            <nav aria-label="Settings sections" style={S('display:flex;flex-direction:column;gap:2px')}>
              {SECTIONS.map((x) => {
                const on = x.id === c.section;
                return <button key={x.id} type="button" className={on ? undefined : 'ghost'} aria-current={on ? 'page' : undefined} onClick={() => { if (!on) { setMoved(true); c.pick(x.id); } }} style={S(row + ';font-weight:' + (on ? 600 : 500) + ';background:' + (on ? '#F4F5F7' : 'transparent'))}>{x.label}</button>;
              })}
              <Link href="/settings/forms" className="ghost" style={S(row + ';font-weight:500;background:transparent')}>Forms</Link>
            </nav>
            {showBar && (
              <div style={S('display:flex;flex-direction:column;gap:10px;padding:14px 8px 8px;border-top:1px solid #EEF0F3')}>
                {!!c.error && <FieldError>{c.error}</FieldError>}
                {saveButtons}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
    {picker}
  </>);
}
