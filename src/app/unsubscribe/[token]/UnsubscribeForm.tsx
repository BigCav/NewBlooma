'use client';
import { useState, useTransition } from 'react';
import { BLACK, FieldError, OUTLINE, dim } from '@/components/ui';
import { AcctFrame, HeadPill, SIDE_CARD } from '@/app/b/[slug]/account/Frame';
import type { SalonHead } from '@/lib/salon-head';
import { S } from '@/app/(dash)/calendar/pickers';
import { setMarketing } from './actions';

export function UnsubscribeForm({ token, head, subscribed }: { token: string; head: SalonHead; subscribed: boolean }) {
  const salon = head.name;
  const [on, setOn] = useState(subscribed);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  const go = (next: boolean) => start(async () => {
    const r = await setMarketing(token, next).catch(() => ({ ok: false }));
    if (!r.ok) { setError('That did not work. Please try again in a moment.'); return; }
    setError(''); setOn(next); setDone(true);
  });
  const button = on
    ? <button type="button" onClick={() => go(false)} disabled={busy} style={S(BLACK + ';flex:0 0 auto;width:100%' + dim(busy))}>{busy ? 'Please wait…' : 'Unsubscribe'}</button>
    : <button type="button" className="ghost" onClick={() => go(true)} disabled={busy} style={S(OUTLINE + ';flex:0 0 auto;width:100%' + dim(busy))}>{busy ? 'Please wait…' : done ? 'Subscribe again' : 'Subscribe'}</button>;
  const note = <p style={S('margin:0;color:#5E6673;font-size:13.5px')}>Booking confirmations and reminders are not affected.</p>;
  return (
    <AcctFrame slug={head.slug} salon={salon} area={head.area} action={<HeadPill open={head.open} />}
      bar={<>{!!error && <div style={S('flex:1 1 100%')}><FieldError>{error}</FieldError></div>}{button}</>}>
      <div className="acct-cols">
        <div className="acct-main">
          <div>
            <h1 className="mg-h1" style={S('margin:0;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>Offers and news</h1>
            <p key={String(on) + String(done)} className={done ? 'bk-fade' : undefined} role="status" style={S('margin:6px 0 0;color:#5E6673;font-size:15px;line-height:1.45')}>{on ? `You are on the list for offers and news from ${salon}.` : done ? `You are unsubscribed. ${salon} will not send you offers or news.` : `You are not receiving offers or news from ${salon}.`}</p>
          </div>
          <div className="only-m">{note}</div>
        </div>
        <aside className="acct-aside only-d" aria-label="Your choice" style={S('position:sticky;top:24px')}>
          <div style={S(SIDE_CARD)}>
            <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Your choice</h2>
            {button}
            {!!error && <FieldError>{error}</FieldError>}
            {note}
          </div>
        </aside>
      </div>
    </AcctFrame>
  );
}
