'use client';
// Converted from the prototype's SignIn.dc.html and MobileSignIn.dc.html (sign in, create account and password reset share one screen).
// "new" is the one extra mode: choosing a new password after following the reset email.
import Link from 'next/link';
import { useState } from 'react';
import { S } from '@/app/(dash)/calendar/pickers';
import { requestReset, setNewPassword, signIn, signUp } from '@/app/auth-actions';
import { BLACK, FieldError, INPUT, Icon, LabelledField, OUTLINE, PasswordInput, dim } from '@/components/ui';
import { TONE } from '@/lib/tones';
import { firstName } from '@/lib/people';

type Mode = 'in' | 'up' | 'reset' | 'new';
const COPY: Record<Mode, { title: string; sub: string; cta: string }> = {
  in: { title: 'Welcome back', sub: 'Sign in to manage your salon.', cta: 'Sign in' },
  up: { title: 'Create your account', sub: 'Set up Blooma in a few minutes. No card needed.', cta: 'Create account' },
  reset: { title: 'Reset your password', sub: 'We will email you a link to choose a new one.', cta: 'Send reset link' },
  new: { title: 'Choose a new password', sub: 'Use at least 8 characters.', cta: 'Save password' },
};
const ASIDE: Record<Mode, [string, string]> = {
  in: ['Your day is ready when you are.', "Today's bookings, clients and sales are all here."],
  up: ['Set up your salon in minutes.', 'No card needed. Share your booking link today.'],
  reset: ['Locked out? It happens.', 'We will email you a link to get back in.'],
  new: ['Your day is ready when you are.', "Today's bookings, clients and sales are all here."],
};
const ALT: Record<Mode, [string, string, Mode] | null> = {
  in: ['New to Blooma?', 'Create account', 'up'],
  up: ['Already have an account?', 'Sign in', 'in'],
  reset: ['Remembered it?', 'Back to sign in', 'in'],
  new: null,
};
const BULLET = <span aria-hidden="true" style={S('width:8px;height:8px;border-radius:999px;background:#8F7CFF;flex:0 0 8px')}></span>;

const TEAM_POINTS = ['See your own appointments and shifts', 'Get notified when clients book you', 'Check out clients in a couple of taps'];
const SALON_POINTS = ['One calendar for the whole team', 'Online booking that fills gaps for you', 'Checkout, receipts and reports in one place'];

/** `invite`: opened from a team invite link, so the name is already known, no salon is set up, and signing up or in finishes joining that salon's team. */
export function AuthView({ mode: initial, invite }: { mode: Mode; invite?: { token: string; name: string; salon: string } | null }) {
  const [mode, setMode] = useState<Mode>(initial);
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [name, setName] = useState('');
  const [show, setShow] = useState(false); const [error, setError] = useState('');
  const [done, setDone] = useState<null | 'created' | 'confirm' | 'sent'>(null);
  // Sign in, create account, forgot password and "check your email" are steps of one page: the form slides forward, or back on the way back
  // to sign in, and the words beside it fade. Nothing moves on the first load, when the whole page is already fading in.
  const [dir, setDir] = useState<'' | 'bk-slide-f' | 'bk-slide-b'>('');
  const [busy, setBusy] = useState(false);
  const goMode = (m: Mode) => { setDir(m === 'in' ? 'bk-slide-b' : 'bk-slide-f'); setMode(m); setError(''); setDone(null); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return;
    if (mode === 'up' && !invite && !name.trim()) { setError('Add your name.'); return; }
    if (mode !== 'new' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setError('Enter a valid email address.'); return; }
    if (mode === 'in' && !pw) { setError('Enter your password.'); return; }
    if ((mode === 'up' || mode === 'new') && pw.length < 8) { setError('Use at least 8 characters for your password.'); return; }
    setBusy(true);
    try {
      const r = mode === 'in' ? await signIn({ email, password: pw, invite: invite?.token }) : mode === 'up' ? await signUp({ name, email, password: pw, invite: invite?.token }) : mode === 'reset' ? await requestReset({ email }) : await setNewPassword({ password: pw });
      if (r?.error) setError(r.error); else if (r?.status) { setDir('bk-slide-f'); setDone(r.status); setError(''); }
    } catch (err: any) { if (err?.digest?.startsWith?.('NEXT_REDIRECT')) throw err; setError('Something went wrong. Please try again.'); } finally { setBusy(false); }
  };
  const joining = !!invite && (mode === 'in' || mode === 'up');
  const c = joining ? { ...COPY[mode], sub: mode === 'up' ? `You are joining ${invite.salon} as ${invite.name}.` : `Sign in to join ${invite.salon}.` } : COPY[mode];
  const aside = joining ? ['You are invited to join the team.', 'See your appointments as soon as you are in.'] : ASIDE[mode];
  const alt = ALT[mode];
  const view = mode + (done ?? ''); const words = dir ? 'fade-in' : undefined;
  const first = firstName(name);
  const dc = done === 'created' ? { t: 'Account created', p: 'Welcome, ' + first + '. Next, tell us about your salon.', href: '/setup', label: 'Set up your salon' }
    : done === 'confirm' ? { t: 'Check your email', p: 'We sent a confirmation link to ' + email.trim() + '. Open it to finish creating your account.', href: '', label: '' }
    : { t: 'Check your email', p: 'If ' + email.trim() + ' has an account, a reset link is on its way.', href: '', label: '' };
  return (
    <div className="cal-root si-root" style={S("display:flex;width:100%;min-height:100vh;box-sizing:border-box;background:#F4F5F7;color:#0E1116;font-family:var(--font-geist-sans),system-ui,sans-serif;font-size:14px;line-height:1.4")}>
      <aside className="si-aside" style={S('flex:0 0 44%;max-width:640px;box-sizing:border-box;background:#0E1116;color:#FFFFFF;padding:56px;display:flex;flex-direction:column;justify-content:space-between;gap:40px')}>
        <Link href="/" aria-label="Blooma home" style={S('align-self:flex-start;display:flex;align-items:center;min-height:44px;color:#FFFFFF;text-decoration:none;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Blooma</Link>
        <div style={S('display:flex;flex-direction:column;gap:28px;max-width:440px')}>
          <h2 key={mode} className={words} style={S('margin:0;font-size:44px;line-height:1.08;font-weight:600;letter-spacing:-0.03em')}>{aside[0]}</h2>
          <ul style={S('margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:14px;color:#C9CDD5;font-size:16px')}>
            {(joining ? TEAM_POINTS : SALON_POINTS).map((t) => <li key={t} style={S('display:flex;gap:12px;align-items:center')}>{BULLET}{t}</li>)}
          </ul>
        </div>
        <div aria-hidden="true" style={S('color:#8A93A0;font-size:13px')}>{' '}</div>
      </aside>
      <main className="si-main" style={S('flex:1 1 auto;min-width:0;overflow-x:clip;display:flex;align-items:center;justify-content:center;padding:56px 32px;box-sizing:border-box')}>
        <div style={S('display:flex;flex-direction:column;gap:24px;width:100%;max-width:420px')}>
          <div className="si-mob" style={S('flex-direction:column;gap:20px')}>
            <Link href="/" aria-label="Blooma home" style={S('align-self:flex-start;display:flex;align-items:center;min-height:44px;color:#0E1116;text-decoration:none;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Blooma</Link>
            <div style={S('display:flex;flex-direction:column;gap:6px;padding:20px;border-radius:24px;background:#0E1116;color:#FFFFFF')}><div key={mode} className={words} style={S('display:flex;flex-direction:column;gap:6px')}><div style={S('font-size:22px;font-weight:600;letter-spacing:-0.02em;line-height:1.15')}>{aside[0]}</div><div style={S('color:#C9CDD5;font-size:14px')}>{aside[1]}</div></div></div>
          </div>
          <div key={view} className={dir || undefined} style={S('display:flex;flex-direction:column;gap:24px')}>
          <div style={S('display:flex;flex-direction:column;gap:8px')}>
            <h1 style={S('margin:0;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-0.025em')}>{c.title}</h1>
            <p style={S('margin:0;color:#5E6673;font-size:15px')}>{c.sub}</p>
          </div>
          {!done && <>
            <form onSubmit={submit} noValidate style={S('display:flex;flex-direction:column;gap:16px')}>
              {mode === 'up' && !invite && <LabelledField id="si-name" label="Your name"><input id="si-name" className="bkf" type="text" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="Full name" autoComplete="name" style={S(INPUT)} /></LabelledField>}
              {mode !== 'new' && <LabelledField id="si-email" label="Email"><input id="si-email" className="bkf" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} placeholder="you@salon.com" autoComplete="email" style={S(INPUT)} /></LabelledField>}
              {mode !== 'reset' && (
                <div style={S('display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px 12px')}>
                  {/* Forgot password sits after the password box in the page's order (so Tab from Email goes to the password), and is drawn at the top right of it. */}
                  <label htmlFor="si-pw" style={S('grid-column:1;grid-row:1;font-size:14px;font-weight:600')}>{mode === 'new' ? 'New password' : 'Password'}</label>
                  <div style={S('grid-column:1 / -1;grid-row:2;min-width:0')}>
                    <PasswordInput id="si-pw" value={pw} onChange={(v) => { setPw(v); setError(''); }} show={show} onToggle={() => setShow(!show)} placeholder="Password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
                  </div>
                  {mode === 'in' && <button type="button" onClick={() => goMode('reset')} style={S('grid-column:2;grid-row:1;border:0;background:transparent;padding:4px 0;color:#5B3DF5;font-size:13.5px;font-weight:600')}>Forgot password?</button>}
                </div>
              )}
              {!!error && <FieldError>{error}</FieldError>}
              <button type="submit" disabled={busy} style={S(BLACK + ';flex:0 0 auto;padding:0 24px' + dim(busy))}>{busy ? 'Please wait…' : c.cta}</button>
            </form>
            {alt && <div style={S('display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px;padding-top:20px;border-top:1px solid #E6E8EC;font-size:14.5px;color:#5E6673')}><span>{alt[0]}</span><button type="button" onClick={() => goMode(alt[2])} style={S('border:0;background:transparent;padding:6px 0;color:#5B3DF5;font-size:14.5px;font-weight:600')}>{alt[1]}</button></div>}
          </>}
          {done && (
            <div role="status" style={S('display:flex;flex-direction:column;gap:16px;padding:20px;border-radius:20px;background:#FFFFFF;border:1px solid #E6E8EC')}>
              <div style={S('display:flex;align-items:center;gap:12px')}>
                <span aria-hidden="true" style={S('flex:0 0 36px;width:36px;height:36px;border-radius:999px;background:' + TONE.green.bg + ';display:flex;align-items:center;justify-content:center')}><Icon name="tick" size={18} color={TONE.green.fg} w={2.6} /></span>
                <div style={S('font-size:16px;font-weight:600')}>{dc.t}</div>
              </div>
              <p style={S('margin:0;color:#5E6673;font-size:14.5px;overflow-wrap:anywhere')}>{dc.p}</p>
              {!!dc.href && <a href={dc.href} style={S(BLACK + ';flex:0 0 auto;padding:0 24px')}>{dc.label}</a>}
              <button onClick={() => goMode('in')} style={S(OUTLINE + ';flex:0 0 auto;padding:0 24px')}>Back to sign in</button>
            </div>
          )}
          </div>
        </div>
      </main>
    </div>
  );
}
