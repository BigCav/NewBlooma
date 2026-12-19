'use client';
// The client's account at one salon: what they have booked, what they have had, their details and password. It sits on the same frame
// as the sign-in page (Frame.tsx), which matches the salon page and the booking steps. Signed out, it shows the sign-in page instead.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { S } from '@/app/(dash)/calendar/pickers';
import { phoneInput } from '@/lib/phone';
import { useAppEnter } from '@/components/Motion';
import { Chip, FIELD_IN, Field, FieldError, Notice, BLACK, OUTLINE, PasswordInput, dim } from '@/components/ui';
import type { ToneName } from '@/lib/tones';
import { clientSignOut } from '../book/actions';
import { SignInView } from './SignInView';
import { AcctFrame, AcctTitle } from './Frame';
import { ACCT_CARD, Busy } from './parts';
import { changePassword, saveDetails } from './actions';

export type BookingRow = { id: string; date: string; when: string; what: string; who: string; meta: string; price: string; status: string; statusLabel: string; statusTone: ToneName; manage: string | null; again: string | null };
type Acct = { name: string; email: string; phone: string };
type Props = { slug: string; salon: string; area: string; account: Acct | null; upcoming: BookingRow[]; past: BookingRow[] };

// The big pills from the shared buttons, at 44px for the small ones in headers and rows.
const pill = (css: string): React.CSSProperties => ({ ...S(css), flex: '0 0 auto', width: 'auto', height: 44, padding: '0 22px', gap: 10 });
const dark = pill(BLACK);
const light = pill(OUTLINE);
const H2 = 'margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em';
const SUB = 'margin:4px 0 0;color:#5E6673;font-size:14px';

export function AccountView(props: Props) {
  useAppEnter(props.account ? 'in' : 'out'); // signing in here swaps the form for the account without changing page
  return <AccountInner key={props.account?.email ?? 'signed-out'} {...props} />;
}

function AccountInner({ slug, salon, area, account, upcoming, past }: Props) {
  const router = useRouter();
  const [saved, setSaved] = useState<Acct>(account ?? { name: '', email: '', phone: '' });
  const [f, setF] = useState<Acct>(saved);
  const [error, setError] = useState(''); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  const [pwOpen, setPwOpen] = useState(false); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [show, setShow] = useState(false);
  const [pwError, setPwError] = useState(''); const [pwNote, setPwNote] = useState(''); const [pwBusy, setPwBusy] = useState(false);
  const [outBusy, setOutBusy] = useState(false); const [leaving, startLeave] = useTransition();
  const t1 = useRef<ReturnType<typeof setTimeout>>(undefined); const t2 = useRef<ReturnType<typeof setTimeout>>(undefined);
  if (!account) return <SignInView slug={slug} salon={salon} area={area} />;

  const dirty = f.name !== saved.name || f.email !== saved.email || f.phone !== saved.phone;
  const setField = (k: keyof Acct, v: string) => { setF({ ...f, [k]: k === 'phone' ? phoneInput(v) : v }); setError(''); setNote(''); };
  const save = async () => {
    if (busy) return;
    setBusy(true); setError('');
    const r = await saveDetails(slug, f).catch(() => ({ error: 'Something went wrong. Please try again.' } as { error?: string; notice?: string }));
    setBusy(false);
    if (r.error) { setError(r.error); return; }
    const v = { name: f.name.trim(), email: f.email.trim().toLowerCase(), phone: f.phone.trim() };
    setSaved(v); setF(v); setNote(r.notice ?? 'Details saved'); clearTimeout(t1.current); t1.current = setTimeout(() => setNote(''), 3000); router.refresh();
  };
  const savePw = async () => {
    if (pwBusy) return;
    if (pw.length < 8) { setPwError('Use at least 8 characters.'); return; }
    if (pw !== pw2) { setPwError('The two passwords do not match.'); return; }
    setPwBusy(true);
    const r = await changePassword(slug, pw).catch(() => ({ error: 'Something went wrong. Please try again.' } as { error?: string; notice?: string }));
    setPwBusy(false);
    if (r.error) { setPwError(r.error); return; }
    setPwOpen(false); setPw(''); setPw2(''); setShow(false); setPwError(''); setPwNote(r.notice ?? 'Password updated'); clearTimeout(t2.current); t2.current = setTimeout(() => setPwNote(''), 3000);
  };
  const signOut = async () => {
    if (outBusy || leaving) return;
    setOutBusy(true);
    await clientSignOut().catch(() => undefined);
    startLeave(() => router.refresh()); // the spinner stays until the sign-in page has replaced this one
    setOutBusy(false);
  };
  const out = outBusy || leaving;
  const pwBox = (id: string, lab: string, val: string, on: (v: string) => void, ph: string) => (
    <Field label={lab} htmlFor={id} bad={!!pwError}>
      <PasswordInput bare ink id={id} value={val} onChange={(v) => { on(v); setPwError(''); }} show={show} onToggle={() => setShow(!show)} placeholder={ph} autoComplete="new-password" onEnter={savePw} />
    </Field>
  );

  return (
    <AcctFrame slug={slug} salon={salon} area={area} signedIn
      action={<Link href={`/b/${slug}/book`} style={dark}>Book now</Link>}>
      <AcctTitle title="Your account" sub={[saved.name, saved.email].filter(Boolean).join(', ')} />
      <div className="acct-cols">
        <div className="acct-main">
          <section aria-label="Upcoming appointments" className="acct-card" style={S(ACCT_CARD)}>
            <h2 style={S(H2)}>Upcoming appointments</h2>
            {upcoming.length ? (
              <ul className="hscroll acct-bleed" style={S('margin-top:0;margin-bottom:0;padding-top:0;padding-bottom:4px;list-style:none;display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x proximity')}>
                {upcoming.map((u) => (
                  <li key={u.id} style={S('flex:0 0 min(320px, 84%);min-width:0;scroll-snap-align:start;box-sizing:border-box;border-radius:20px;background:#F4F5F7;padding:18px;display:flex;flex-direction:column;justify-content:space-between;gap:14px')}>
                    <span style={S('min-width:0')}>
                      <span style={S('display:block;font-size:17px;font-weight:600;letter-spacing:-0.01em')}>{u.when}</span>
                      <span style={S('display:block;margin-top:4px;font-size:14.5px;overflow-wrap:anywhere')}>{u.what}{u.who ? ` with ${u.who}` : ''}</span>
                      <span style={S('display:block;margin-top:2px;color:#5E6673;font-size:13px')}>{u.meta}, pay at the salon{u.status === 'pending' ? ', awaiting confirmation' : ''}</span>
                    </span>
                    {u.manage
                      ? <Link href={u.manage} aria-label={`Change or cancel ${u.what} on ${u.when}`} style={{ ...dark, width: '100%', padding: '0 20px' }}>Change or cancel</Link>
                      : <span style={S('align-self:flex-start')}><Chip tone={u.statusTone}>{u.statusLabel}</Chip></span>}
                  </li>
                ))}
              </ul>
            ) : (
              <div style={S('display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px;border-radius:16px;background:#F4F5F7')}>
                <p style={S('margin:0;color:#5E6673;font-size:15px')}>You have nothing booked right now.</p>
                <Link href={`/b/${slug}/book`} style={light}>Book an appointment</Link>
              </div>
            )}
          </section>
          <section aria-label="Past visits" className="acct-card" style={S(ACCT_CARD + ';gap:4px')}>
            <h2 style={S(H2 + ';margin-bottom:8px')}>Past visits</h2>
            {past.length ? (
              <ul style={S('margin:0;padding:0;list-style:none')}>
                {past.map((p) => (
                  <li key={p.id} style={S('display:flex;align-items:center;gap:12px;padding:14px 0;border-top:1px solid #EEF0F3')}>
                    <span style={S('flex:1 1 auto;min-width:0')}>
                      <span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{p.what}</span>
                      <span style={S('display:block;margin-top:2px;font-size:13px;color:#5E6673;overflow-wrap:anywhere')}>{p.date}{p.who ? ` with ${p.who}` : ''}</span>
                    </span>
                    <span style={S('flex:0 0 auto;font-size:14px;font-weight:600;color:#5E6673')}>{p.price}</span>
                    <Link href={`/b/${slug}/book${p.again ? `?service=${p.again}` : ''}`} aria-label={`Book ${p.what} again`} style={{ ...light, padding: '0 18px' }}>Book again</Link>
                  </li>
                ))}
              </ul>
            ) : <p style={S('margin:0;color:#5E6673;font-size:15px')}>Your past visits will show here.</p>}
          </section>
        </div>
        <div className="acct-aside">
          <section aria-label="Your details" className="acct-card" style={S(ACCT_CARD + ';gap:12px')}>
            <div style={S('margin-bottom:4px')}><h2 style={S(H2)}>Your details</h2><p style={S(SUB)}>We fill these in when you book.</p></div>
            <Field label="Full name" htmlFor="ca-name"><input id="ca-name" type="text" autoComplete="name" value={f.name} onChange={(e) => setField('name', e.target.value)} placeholder="Your name" style={FIELD_IN} /></Field>
            <Field label="Email" htmlFor="ca-email"><input id="ca-email" type="email" autoComplete="email" value={f.email} onChange={(e) => setField('email', e.target.value)} placeholder="you@example.com" style={FIELD_IN} /></Field>
            <Field label="Phone" htmlFor="ca-phone"><input id="ca-phone" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="Required" style={FIELD_IN} /></Field>
            {!!error && <FieldError>{error}</FieldError>}
            <div style={S('display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:4px')}>
              <button onClick={save} disabled={!dirty || busy} aria-busy={busy || undefined} style={S(BLACK + ';gap:10px' + dim(!dirty && !busy) + (busy ? ';cursor:default' : ''))}>{busy ? <><Busy />Saving</> : 'Save changes'}</button>
              {!!note && <Notice>{note}</Notice>}
            </div>
          </section>
          <section aria-label="Password" className="acct-card" style={S(ACCT_CARD + ';gap:12px')}>
            <div style={S('display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px')}>
              <div><h2 style={S(H2)}>Password</h2><p style={S(SUB)}>Use at least 8 characters.</p></div>
              {!pwOpen && <button onClick={() => { setPwOpen(true); setPwNote(''); }} style={light}>Change</button>}
            </div>
            {pwOpen && (<div className="bk-slide-f" style={S('display:flex;flex-direction:column;gap:12px')}>
              {pwBox('ca-pw', 'New password', pw, setPw, 'At least 8 characters')}
              {pwBox('ca-pw2', 'Confirm new password', pw2, setPw2, 'Type it again')}
              {!!pwError && <FieldError>{pwError}</FieldError>}
              <div style={S('display:flex;gap:10px')}>
                <button onClick={savePw} disabled={pwBusy} aria-busy={pwBusy || undefined} style={S(BLACK + ';gap:10px' + (pwBusy ? ';cursor:default' : ''))}>{pwBusy ? <><Busy />Saving</> : 'Update password'}</button>
                <button onClick={() => { setPwOpen(false); setPw(''); setPw2(''); setPwError(''); setShow(false); }} disabled={pwBusy} style={S(OUTLINE)}>Cancel</button>
              </div>
            </div>)}
            {!!pwNote && <Notice>{pwNote}</Notice>}
          </section>
          <button onClick={signOut} disabled={out} aria-busy={out || undefined} style={S(OUTLINE + ';flex:0 0 auto;gap:10px' + (out ? ';cursor:default' : ''))}>{out ? <><Busy />Signing out</> : 'Sign out'}</button>
        </div>
      </div>
    </AcctFrame>
  );
}
