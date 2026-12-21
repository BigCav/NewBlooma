'use client';
// Card payment setup, styled like the rest of Settings (same cards, switches, fields and mobile sheet-less layout).
import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/Chrome';
import { S } from '../../calendar/pickers';
import { BACK as BACK_ICON, BAR, BLACK, CARD, FIELD_IN, Field as CardField, FieldError, Notice, OUTLINE, PAGE, ScreenHeader, RING, SwitchRow, dim, DESK_FRAME, OUTLINE_MD } from '@/components/ui';
import { SettingsCards } from '../SettingsView';
import { checkTerminal, savePayments } from './actions';

type Props = { logs: { ref: string; label: string }[]; taxInclusive: boolean; online: boolean; terminal: boolean; station: string; saved: { online_user: boolean; online_key: boolean; hit_user: boolean; hit_key: boolean } };


function useForm(p: Props) {
  const router = useRouter();
  const [busy, startT] = useTransition();
  const [narrow, setNarrow] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width:767px)');
    const f = () => setNarrow(mq.matches);
    f(); mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  const [v, setV] = useState({ inclusive: p.taxInclusive, online: p.online, terminal: p.terminal, station: p.station, online_user: '', online_key: '', hit_user: '', hit_key: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [logTxn, setLogTxn] = useState('');
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => { setV((o) => ({ ...o, [k]: val })); setError(''); setNotice(''); };
  const save = () => startT(async () => {
    const fd = new FormData();
    fd.set('tax_mode', v.inclusive ? 'inclusive' : 'exclusive');
    if (v.online) fd.set('online_cards_enabled', 'on');
    if (v.terminal) fd.set('terminal_enabled', 'on');
    fd.set('terminal_station_id', v.station);
    for (const k of ['online_user', 'online_key', 'hit_user', 'hit_key'] as const) fd.set(k, v[k]);
    const r: any = await savePayments(null, fd);
    if (r?.error) { setError(r.error); setNotice(''); return; }
    setV((o) => ({ ...o, online_user: '', online_key: '', hit_user: '', hit_key: '' }));
    setError(''); setNotice('Payment settings saved'); router.refresh();
  });
  const test = () => startT(async () => {
    const r = await checkTerminal();
    if (r.error) { setError(r.error); setNotice(''); return; }
    setError(''); setNotice(r.ok ?? '');
  });
  return { narrow, v, set, save, test, busy, error, notice, logs: p.logs, logTxn, setLogTxn, saved: p.saved, back: () => router.push('/settings?section=payments') };
}
type C = ReturnType<typeof useForm>;


/** Desktop: a page like the other settings sections, with each area in its own card on the left and Save in a card on the right. */
function Desktop({ c }: { c: C }) {
  const { v, set, saved } = c;
  const NOTE = 'margin:0;font-size:13.5px;line-height:1.45;color:#5E6673';
  const H2 = 'margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em';
  const PANEL = 'box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:14px';
  const tile = (on: boolean) => 'flex:1 1 0;min-height:52px;padding:10px 12px;border-radius:16px;font:inherit;font-size:14.5px;font-weight:500;cursor:pointer;text-align:center;border:1px solid ' + (on ? '#0E1116' : '#E6E8EC') + ';background:' + (on ? '#0E1116' : '#FFFFFF') + ';color:' + (on ? '#FFFFFF' : '#0E1116');
  const head = (t: string, n: string) => <div><h2 style={S(H2)}>{t}</h2><p style={S(NOTE + ';margin-top:4px')}>{n}</p></div>;
  return (
    <div className="only-d d-cal cal-root desk-frame" style={S(DESK_FRAME)}>
      <div style={S('width:100%;max-width:1100px;margin:0 auto;display:flex;flex-direction:column;gap:28px')}>
        <header style={S('display:flex;align-items:center;gap:14px;min-width:0')}>
          <Link href="/settings?section=payments" className="ghost" aria-label="Back to payments" style={S(RING)}>{BACK_ICON}</Link>
          <div style={S('min-width:0')}>
            <h1 style={S('margin:0;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>Card payments</h1>
            <p style={S('margin:4px 0 0;font-size:15px;color:#5E6673')}>Windcave setup and GST mode</p>
          </div>
        </header>
        <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px')}>
          <div style={S('flex:999 1 480px;min-width:0;display:flex;flex-direction:column;gap:20px')}>
            <section aria-label="Prices are" style={S(PANEL)}>
              {head('Prices are', 'Whether the prices on your menu already include GST.')}
              <div role="group" aria-label="Prices are" style={S('display:flex;gap:10px')}>
                <button onClick={() => set('inclusive', true)} aria-pressed={v.inclusive} style={S(tile(v.inclusive))}>GST inclusive</button>
                <button onClick={() => set('inclusive', false)} aria-pressed={!v.inclusive} style={S(tile(!v.inclusive))}>GST exclusive</button>
              </div>
            </section>
            <section aria-label="Card payments on screen" style={S(PANEL)}>
              {head('Card payments on screen', "Opens Windcave's secure payment page for the client to enter their card.")}
              <div style={S('margin:-4px 0')}><SwitchRow id="wc-online-d" title="Take card payments on screen" on={v.online} toggle={() => set('online', !v.online)} last /></div>
              <div style={S('display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px')}>
                <Key id="wc-ou-d" label="Windcave REST user" value={v.online_user} set={(x) => set('online_user', x)} saved={saved.online_user} />
                <Key id="wc-ok-d" label="Windcave REST key" value={v.online_key} set={(x) => set('online_key', x)} saved={saved.online_key} secret />
              </div>
            </section>
            <section aria-label="Card terminal" style={S(PANEL)}>
              {head('Card terminal', 'Windcave HIT. Sends the amount to your terminal.')}
              <div style={S('margin:-4px 0')}><SwitchRow id="wc-term-d" title="Use a card terminal" on={v.terminal} toggle={() => set('terminal', !v.terminal)} last /></div>
              <div style={S('display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px')}>
                <Key id="wc-st-d" label="Terminal station ID" value={v.station} set={(x) => set('station', x)} />
                <Key id="wc-hu-d" label="HIT user" value={v.hit_user} set={(x) => set('hit_user', x)} saved={saved.hit_user} />
                <Key id="wc-hk-d" label="HIT key" value={v.hit_key} set={(x) => set('hit_key', x)} saved={saved.hit_key} secret />
              </div>
              <div style={S('display:flex;flex-wrap:wrap;align-items:center;gap:12px')}>
                <button onClick={c.test} disabled={c.busy} className="ghost" style={S(OUTLINE_MD + ';flex:0 0 auto' + dim(c.busy))}>Test terminal connection</button>
                <p style={S(NOTE + ';flex:1 1 240px')}>Save first, then test. Testing asks Windcave about a made-up payment, so nothing is charged.</p>
              </div>
            </section>
            <section aria-label="Terminal log" style={S(PANEL)}>
              {head('Terminal log', 'Every message sent to the terminal and every reply, with the time (UTC). Windcave asks for this when a payment needs investigating.')}
              <div style={S('display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px')}>
                <div style={S('flex:1 1 280px;min-width:0')}>
                  <CardField label="Which payment" htmlFor="wc-log-d">
                    <select id="wc-log-d" value={c.logTxn} onChange={(e) => c.setLogTxn(e.target.value)} style={FIELD_IN}>
                      <option value="">Everything from the last 30 days</option>
                      {c.logs.map((l) => <option key={l.ref} value={l.ref}>{l.label}</option>)}
                    </select>
                  </CardField>
                </div>
                <a href={'/api/windcave/log' + (c.logTxn ? '?txn=' + encodeURIComponent(c.logTxn) : '')} download className="ghost" style={S(OUTLINE_MD + ';flex:0 0 auto;text-decoration:none')}>Download log</a>
              </div>
            </section>
          </div>
          <aside aria-label="Save" style={S('flex:1 1 300px;max-width:360px;min-width:0;position:sticky;top:24px;' + PANEL)}>
            <h2 style={S(H2)}>Payments</h2>
            <p style={S(NOTE)}>Keys you have saved stay hidden. Leave a key blank to keep it as it is.</p>
            {!!c.error && <FieldError>{c.error}</FieldError>}
            {!!c.notice && <Notice inline>{c.notice}</Notice>}
            <button onClick={c.save} disabled={c.busy} style={S(BLACK + ';flex:0 0 auto;width:100%' + dim(c.busy))}>{c.busy ? 'Saving…' : 'Save payment settings'}</button>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Key({ id, label, value, set, secret, saved, ph }: { id: string; label: string; value: string; set: (v: string) => void; secret?: boolean; saved?: boolean; ph?: string }) {
  return (
    <CardField label={label + (saved ? ' (saved)' : '')} htmlFor={id}>
      <input id={id} type={secret ? 'password' : 'text'} value={value} onChange={(e) => set(e.target.value)} autoComplete={secret ? 'new-password' : 'off'} placeholder={saved ? 'Leave blank to keep what is saved' : ph ?? ''} style={FIELD_IN} />
    </CardField>
  );
}

/** A page with its own back arrow, a card per area, and a Save bar: full page on the phone, inside the drawer on a computer. */
function Mobile({ c, drawer }: { c: C; drawer?: boolean }) {
  const { v, set, saved } = c;
  const H3 = 'margin:6px 0 0;font-size:16px;font-weight:600;letter-spacing:-0.01em';
  const NOTE = 'margin:2px 0 0;font-size:13px;color:#5E6673';
  const tile = (on: boolean) => 'flex:1 1 0;min-height:56px;padding:10px 12px;border-radius:16px;font:inherit;font-size:14px;font-weight:500;cursor:pointer;text-align:center;border:1px solid ' + (on ? '#0E1116' : '#E6E8EC') + ';background:' + (on ? '#0E1116' : '#FFFFFF') + ';color:' + (on ? '#FFFFFF' : '#0E1116');
  return (
    <div role={drawer ? 'dialog' : undefined} aria-label={drawer ? 'Card payments' : undefined} className={drawer ? undefined : 'only-m m-cal cal-root'} style={S(drawer ? PAGE : PAGE.replace('position:absolute;left:0;right:0;top:0;bottom:0;z-index:5;display:flex;', 'position:relative;width:100%;height:100dvh;box-sizing:border-box;'))}>
      {/* In the drawer Back is a button, so Esc and a click on the blurred area close it the same way. */}
      <ScreenHeader title="Card payments" sub="Windcave setup and GST mode" backLabel="Back" {...(drawer ? { onBack: c.back } : { backHref: '/settings?section=payments', backLabel: 'Back to payments' })} />
      <main className="page" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:16px 20px 24px;display:flex;flex-direction:column;gap:14px')}>
        <div><h3 style={S(H3)}>Prices are</h3></div>
        <div role="group" aria-label="Prices are" style={S('display:flex;gap:10px')}>
          <button onClick={() => set('inclusive', true)} aria-pressed={v.inclusive} style={S(tile(v.inclusive))}>GST inclusive</button>
          <button onClick={() => set('inclusive', false)} aria-pressed={!v.inclusive} style={S(tile(!v.inclusive))}>GST exclusive</button>
        </div>

        <div><h3 style={S(H3)}>Card payments on screen</h3><p style={S(NOTE)}>Opens Windcave's secure payment page for the client to enter their card.</p></div>
        <section style={S(CARD)}><SwitchRow id="wc-online" title="Take card payments on screen" on={v.online} toggle={() => set('online', !v.online)} last /></section>
        <Key id="wc-ou" label="Windcave REST user" value={v.online_user} set={(x) => set('online_user', x)} saved={saved.online_user} />
        <Key id="wc-ok" label="Windcave REST key" value={v.online_key} set={(x) => set('online_key', x)} saved={saved.online_key} secret />

        <div><h3 style={S(H3)}>Card terminal</h3><p style={S(NOTE)}>Windcave HIT. Sends the amount to your terminal.</p></div>
        <section style={S(CARD)}><SwitchRow id="wc-term" title="Use a card terminal" on={v.terminal} toggle={() => set('terminal', !v.terminal)} last /></section>
        <Key id="wc-st" label="Terminal station ID" value={v.station} set={(x) => set('station', x)} />
        <Key id="wc-hu" label="HIT user" value={v.hit_user} set={(x) => set('hit_user', x)} saved={saved.hit_user} />
        <Key id="wc-hk" label="HIT key" value={v.hit_key} set={(x) => set('hit_key', x)} saved={saved.hit_key} secret />
        <p style={S(NOTE)}>Save first, then test. Testing asks Windcave about a made-up payment, so nothing is charged.</p>
        <button onClick={c.test} disabled={c.busy} className="ghost" style={S(OUTLINE + ';flex:0 0 auto' + dim(c.busy))}>Test terminal connection</button>

        <div><h3 style={S(H3)}>Terminal log</h3><p style={S(NOTE)}>Every message sent to the terminal and every reply, with the time (UTC). Windcave asks for this when a payment needs investigating.</p></div>
        <CardField label="Which payment" htmlFor="wc-log">
          <select id="wc-log" value={c.logTxn} onChange={(e) => c.setLogTxn(e.target.value)} style={FIELD_IN}>
            <option value="">Everything from the last 30 days</option>
            {c.logs.map((l) => <option key={l.ref} value={l.ref}>{l.label}</option>)}
          </select>
        </CardField>
        <a href={'/api/windcave/log' + (c.logTxn ? '?txn=' + encodeURIComponent(c.logTxn) : '')} download className="ghost" style={S(OUTLINE + ';flex:0 0 auto;text-decoration:none')}>Download log</a>
      </main>
      <div className="fe-b" style={S(BAR)}>
        {!!c.error && <FieldError>{c.error}</FieldError>}
        {!!c.notice && <Notice inline>{c.notice}</Notice>}
        <button onClick={c.save} disabled={c.busy} style={S(BLACK + ';flex:0 0 auto' + dim(c.busy))}>{c.busy ? 'Saving…' : 'Save payment settings'}</button>
      </div>
    </div>
  );
}

export function WindcaveView(p: Props) {
  const c = useForm(p);
  return (<>
    {c.narrow !== false && <Mobile c={c} />}
    {c.narrow !== true && <Desktop c={c} />}
  </>);
}
