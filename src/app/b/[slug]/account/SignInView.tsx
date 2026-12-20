'use client';
// The customer's sign-in page at one salon, with "forgot password" as steps of the same card: sign in, ask for a link, check your email,
// and (from the emailed link) choose a new password. It sits on the salon page's frame (Frame.tsx); the steps slide like the booking
// steps, and every button that waits on the server shows a spinner and stays pressed until the answer is in.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { S } from '@/app/(dash)/calendar/pickers';
import { BLACK, FIELD_IN, Field, FieldError, Icon, OUTLINE, PasswordInput } from '@/components/ui';
import { TONE } from '@/lib/tones';
import { holdToast } from '@/components/toast';
import { clientSignIn } from '../book/actions';
import { finishClientReset, requestClientReset } from './actions';
import { AcctFrame, AcctTitle } from './Frame';
import { ACCT_CARD, Busy, INK_LINK } from './parts';

type Step = 'in' | 'forgot' | 'sent' | 'new' | 'expired';
const COPY: Record<Step, [string, string]> = {
  in: ['Sign in', 'Use your Blooma account to see your appointments, change or cancel them, and book again faster.'],
  forgot: ['Reset your password', 'We will email you a link to choose a new one.'],
  sent: ['Check your email', ''],
  new: ['Choose a new password', 'Use at least 8 characters.'],
  expired: ['This link has expired', 'Reset links work once and last for one hour. We can email you a new one.'],
};
const PERKS = ['One account for every salon on Blooma', 'See your upcoming visits', 'Change or cancel in a tap', 'Your details filled in for you'];

export function SignInView({ slug, salon, area, start = 'in', token = '' }: { slug: string; salon: string; area: string; start?: 'in' | 'new' | 'expired'; token?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(start);
  const [dir, setDir] = useState<'' | 'bk-slide-f' | 'bk-slide-b'>(''); // nothing slides on the first load
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [show, setShow] = useState(false);
  const [error, setError] = useState<{ text: string; field: 'email' | 'pw' | '' }>({ text: '', field: '' });
  const [busy, setBusy] = useState(false);
  // Signed in: the account loads in place, and the button keeps its spinner until it has.
  const [loading, startLoad] = useTransition();
  const waiting = busy || loading;
  const fail = (text: string, field: 'email' | 'pw' | '' = '') => setError({ text, field });
  const go = (s: Step) => { setDir(s === 'in' ? 'bk-slide-b' : 'bk-slide-f'); setStep(s); fail(''); setPw(''); setShow(false); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (waiting) return;
    if (step !== 'new' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { fail('Enter a valid email address.', 'email'); return; }
    if (step === 'in' && !pw) { fail('Enter your password.', 'pw'); return; }
    if (step === 'new' && pw.length < 8) { fail('Use at least 8 characters.', 'pw'); return; }
    setBusy(true); fail('');
    try {
      if (step === 'in') {
        const r = await clientSignIn({ slug, email, password: pw });
        if (r.error) fail(r.error, 'pw');
        else { startLoad(() => router.refresh()); setBusy(false); return; } // the spinner stays (loading) until the account replaces this page
      } else if (step === 'forgot') { const r = await requestClientReset(slug, email); if (r.error) fail(r.error, 'email'); else go('sent'); }
      else {
        const r = await finishClientReset(slug, token, pw);
        if (r.expired) go('expired');
        else if (r.error) fail(r.error, 'pw');
        else { holdToast('Password updated', 3000)(); startLoad(() => router.replace(`/b/${slug}/account`)); setBusy(false); return; } // replace, so Back never returns to a used link
      }
    } catch { fail('Something went wrong. Please try again.'); }
    setBusy(false);
  };
  const [title, sub] = COPY[step];
  const emailBox = (
    <Field label="Email" htmlFor="cs-email" bad={error.field === 'email'}>
      <input id="cs-email" type="email" inputMode="email" autoComplete="email" value={email} aria-invalid={error.field === 'email' || undefined}
        onChange={(e) => { setEmail(e.target.value); fail(''); }} placeholder="you@example.com" style={FIELD_IN} />
    </Field>
  );
  const pwBox = (id: string, label: string, ph: string, ac: 'current-password' | 'new-password') => (
    <Field label={label} htmlFor={id} bad={error.field === 'pw'}>
      <PasswordInput bare ink id={id} value={pw} onChange={(v) => { setPw(v); fail(''); }} show={show} onToggle={() => setShow(!show)} placeholder={ph} autoComplete={ac} />
    </Field>
  );
  const submitBtn = (label: string, busyLabel: string) => (
    <button type="submit" disabled={waiting} aria-busy={waiting || undefined} style={S(BLACK + ';flex:0 0 auto;gap:10px' + (waiting ? ';cursor:default' : ''))}>{waiting ? <><Busy />{busyLabel}</> : label}</button>
  );
  const back = <button type="button" onClick={() => go('in')} disabled={waiting} style={S(OUTLINE + ';flex:0 0 auto')}>Back to sign in</button>;
  return (
    <AcctFrame slug={slug} salon={salon} area={area} signedIn={false}>
      <div key={step} className={dir || undefined}><AcctTitle title={title} sub={sub || undefined} /></div>
      <div className="acct-cols">
        <div className="acct-main">
          <div className="acct-card" style={S(ACCT_CARD + ';overflow:clip')}>
            <form key={step} className={dir || undefined} onSubmit={submit} noValidate style={S('display:flex;flex-direction:column;gap:12px')}>
              {step === 'in' && <>
                {emailBox}
                {pwBox('cs-pw', 'Password', 'Your password', 'current-password')}
                <button type="button" onClick={() => go('forgot')} disabled={waiting} style={S(INK_LINK + ';align-self:flex-end;margin:-6px 0 -4px')}>Forgot password?</button>
                {!!error.text && <FieldError>{error.text}</FieldError>}
                {submitBtn('Sign in', 'Signing in')}
                <p style={S('margin:4px 0 0;padding:14px 16px;border-radius:16px;background:#F4F5F7;font-size:14px;color:#5E6673;line-height:1.45')}>
                  New here? <Link href={`/b/${slug}/book`} style={S('color:#0E1116;font-weight:500;text-decoration:underline;text-underline-offset:3px')}>Book an appointment</Link> and turn on “Create a Blooma account”. One account works at every salon on Blooma.
                </p>
              </>}
              {step === 'forgot' && <>
                {emailBox}
                {!!error.text && <FieldError>{error.text}</FieldError>}
                {submitBtn('Send reset link', 'Sending')}
                {back}
              </>}
              {step === 'sent' && <>
                <div role="status" style={S('display:flex;gap:12px;align-items:flex-start')}>
                  <span aria-hidden style={S('flex:0 0 36px;width:36px;height:36px;border-radius:999px;background:' + TONE.green.bg + ';display:flex;align-items:center;justify-content:center')}><Icon name="tick" size={18} color={TONE.green.fg} w={2.6} /></span>
                  <p style={S('margin:0;font-size:15px;line-height:1.45;color:#5E6673;overflow-wrap:anywhere')}>If {email.trim()} has a Blooma account, a reset link is on its way. It lasts for one hour. If you cannot see it, look in your spam folder.</p>
                </div>
                {back}
              </>}
              {step === 'new' && <>
                {pwBox('cs-new', 'New password', 'At least 8 characters', 'new-password')}
                {!!error.text && <FieldError>{error.text}</FieldError>}
                {submitBtn('Save password', 'Saving')}
              </>}
              {step === 'expired' && <>
                <button type="button" onClick={() => go('forgot')} style={S(BLACK + ';flex:0 0 auto')}>Email me a new link</button>
                {back}
              </>}
            </form>
          </div>
        </div>
        <aside className="acct-aside only-d" aria-label="Why sign in">
          <div className="acct-card" style={S(ACCT_CARD + ';gap:0')}>
            <h2 style={S('margin:0 0 12px;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>With your account</h2>
            {PERKS.map((t) => (
              <div key={t} style={S('display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #EEF0F3;font-size:15px')}>
                <span aria-hidden style={S('flex:0 0 24px;width:24px;height:24px;border-radius:999px;background:#F4F5F7;display:flex;align-items:center;justify-content:center')}><Icon name="tick" size={14} color="#0E1116" w={2.4} /></span>{t}
              </div>
            ))}
          </div>
        </aside>
      </div>
    </AcctFrame>
  );
}
