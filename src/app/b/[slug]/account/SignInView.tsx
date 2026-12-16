'use client';
// The customer's sign-in page at one salon, with "forgot password" as steps of the same card: sign in, ask for a link, check your email,
// and (from the emailed link) choose a new password. The steps slide like every other step in the app; the rest of the page stays still.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { S } from '@/app/(dash)/calendar/pickers';
import { BLACK, FieldError, Icon, LabelledField, OUTLINE, PasswordInput, dim } from '@/components/ui';
import { TONE } from '@/lib/tones';
import { clientSignIn } from '../book/actions';
import { finishClientReset, requestClientReset } from './actions';
import { holdToast } from '@/components/toast';
import { card, input, page } from './styles';

type Step = 'in' | 'forgot' | 'sent' | 'new' | 'expired';
const COPY: Record<Step, [string, string]> = {
  in: ['Your account', 'Sign in to see and manage your appointments.'],
  forgot: ['Reset your password', 'We will email you a link to choose a new one.'],
  sent: ['Check your email', ''],
  new: ['Choose a new password', 'Use at least 8 characters.'],
  expired: ['This link has expired', 'Reset links work once and last for one hour. We can email you a new one.'],
};
const link = 'border:0;background:transparent;padding:0;min-height:44px;color:#5B3DF5;font:inherit;font-size:14px;font-weight:600;cursor:pointer';

export function SignInView({ slug, salon, start = 'in', token = '' }: { slug: string; salon: string; start?: 'in' | 'new' | 'expired'; token?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(start);
  const [dir, setDir] = useState<'' | 'bk-slide-f' | 'bk-slide-b'>(''); // nothing slides on the first load, when the page itself is fading in
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [show, setShow] = useState(false);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const go = (s: Step) => { setDir(s === 'in' ? 'bk-slide-b' : 'bk-slide-f'); setStep(s); setError(''); setPw(''); setShow(false); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return;
    if (step !== 'new' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setError('Enter a valid email address.'); return; }
    if (step === 'in' && !pw) { setError('Enter your password.'); return; }
    if (step === 'new' && pw.length < 8) { setError('Use at least 8 characters.'); return; }
    setBusy(true); setError('');
    try {
      if (step === 'in') { const r = await clientSignIn({ slug, email, password: pw }); if (r.error) setError(r.error); else router.refresh(); }
      else if (step === 'forgot') { const r = await requestClientReset(slug, email); if (r.error) setError(r.error); else go('sent'); }
      else {
        const r = await finishClientReset(slug, token, pw);
        if (r.expired) go('expired');
        else if (r.error) setError(r.error);
        else { holdToast('Password updated', 3000)(); router.replace(`/b/${slug}/account`); return; } // replace, so Back never returns to a used link
      }
    } catch { setError('Something went wrong. Please try again.'); }
    setBusy(false);
  };
  const [title, sub] = COPY[step];
  const emailBox = <LabelledField id="cs-email" label="Email"><input id="cs-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} placeholder="you@example.com" style={input} /></LabelledField>;
  const back = <button type="button" onClick={() => go('in')} style={S(OUTLINE + ';flex:0 0 auto')}>Back to sign in</button>;
  return (
    <div style={{ ...page, display: 'flex', alignItems: 'center' }}><div style={{ maxWidth: 1000, width: '100%', margin: '0 auto', padding: '24px 20px 56px', display: 'flex', flexDirection: 'column', gap: 20, boxSizing: 'border-box' }}>
      <Link href={`/b/${slug}`} className="only-m" style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', color: '#0E1116', textDecoration: 'none' }}>{salon}</Link>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', gap: 20 }}>
        <aside className="only-d" style={{ display: 'flex', flex: '1 1 0', minWidth: 0, boxSizing: 'border-box', borderRadius: 28, background: '#0E1116', color: '#FFFFFF', padding: 40, flexDirection: 'column', justifyContent: 'space-between', gap: 40 }}>
          <Link href={`/b/${slug}`} style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', color: '#FFFFFF', textDecoration: 'none' }}>{salon}</Link>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h2 style={{ margin: 0, fontSize: 32, lineHeight: 1.15, fontWeight: 600, letterSpacing: '-0.03em' }}>Your appointments, all in one place.</h2>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {['See your upcoming visits', 'Change or cancel in a tap', 'Rebook your favourites faster', 'Your details saved for next time'].map((t) => (
                <li key={t} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 15, color: '#D5D9E0' }}>
                  <span aria-hidden style={{ flex: '0 0 auto', width: 22, height: 22, borderRadius: 999, background: TONE.purple.bg, color: TONE.purple.fg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>✓</span>{t}
                </li>
              ))}
            </ul>
          </div>
        </aside>
        {/* The card keeps the sign-in form's height, so the page does not jump between steps. */}
        <div className="cs-card" style={{ ...card, flex: '1 1 0', minWidth: 0, padding: 32, overflow: 'clip' }}>
          <form key={step} className={dir || undefined} onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div><h1 style={{ margin: 0, fontSize: 28, lineHeight: 1.15, fontWeight: 600, letterSpacing: '-0.03em' }}>{title}</h1>
              {!!sub && <p style={{ margin: '6px 0 0', color: '#5E6673' }}>{sub}</p>}</div>
            {step === 'in' && <>
              {emailBox}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <LabelledField id="cs-pw" label="Password"><PasswordInput id="cs-pw" value={pw} onChange={(v) => { setPw(v); setError(''); }} show={show} onToggle={() => setShow(!show)} placeholder="Password" autoComplete="current-password" /></LabelledField>
                <button type="button" onClick={() => go('forgot')} style={S(link + ';align-self:flex-end;margin-bottom:-12px')}>Forgot password?</button>
              </div>
              {!!error && <FieldError>{error}</FieldError>}
              <button type="submit" disabled={busy} style={S(BLACK + ';flex:0 0 auto' + dim(busy))}>{busy ? 'Signing in…' : 'Sign in'}</button>
              <div style={{ padding: '14px 16px', borderRadius: 16, background: '#F4F5F7', fontSize: 13.5, color: '#5E6673', lineHeight: 1.45 }}>
                <strong style={{ color: '#0E1116', fontWeight: 600 }}>New here?</strong> <Link href={`/b/${slug}/book`} style={{ color: '#5B3DF5', fontWeight: 600, textDecoration: 'none' }}>Book an appointment</Link> and tick “Save my details for next time” to create your account.
              </div>
            </>}
            {step === 'forgot' && <>
              {emailBox}
              {!!error && <FieldError>{error}</FieldError>}
              <button type="submit" disabled={busy} style={S(BLACK + ';flex:0 0 auto' + dim(busy))}>{busy ? 'Please wait…' : 'Send reset link'}</button>
              {back}
            </>}
            {step === 'sent' && <>
              <div role="status" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span aria-hidden style={S('flex:0 0 36px;width:36px;height:36px;border-radius:999px;background:' + TONE.green.bg + ';display:flex;align-items:center;justify-content:center')}><Icon name="tick" size={18} color={TONE.green.fg} w={2.6} /></span>
                <p style={{ margin: 0, fontSize: 15, color: '#5E6673', overflowWrap: 'anywhere' }}>If {email.trim()} has an account at {salon}, a reset link is on its way. It lasts for one hour. If you cannot see it, look in your spam folder.</p>
              </div>
              {back}
            </>}
            {step === 'new' && <>
              <LabelledField id="cs-new" label="New password"><PasswordInput id="cs-new" value={pw} onChange={(v) => { setPw(v); setError(''); }} show={show} onToggle={() => setShow(!show)} placeholder="At least 8 characters" autoComplete="new-password" /></LabelledField>
              {!!error && <FieldError>{error}</FieldError>}
              <button type="submit" disabled={busy} style={S(BLACK + ';flex:0 0 auto' + dim(busy))}>{busy ? 'Saving…' : 'Save password'}</button>
            </>}
            {step === 'expired' && <>
              <button type="button" onClick={() => go('forgot')} style={S(BLACK + ';flex:0 0 auto')}>Email me a new link</button>
              {back}
            </>}
          </form>
        </div>
      </div>
    </div></div>
  );
}
