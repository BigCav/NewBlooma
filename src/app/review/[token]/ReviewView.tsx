'use client';
// The public review page, on the same frame as the salon, booking and appointment pages.
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { S } from '../../(dash)/calendar/pickers';
import { CardRow, CardRows } from '@/components/PageFlow';
import { AcctFrame, HeadPill, SIDE_CARD, leaveOnLink } from '@/app/b/[slug]/account/Frame';
import type { SalonHead } from '@/lib/salon-head';
import { submitReview } from './actions';
import { BLACK, FieldError, LabelledField, OUTLINE, TEXTAREA, dim } from '@/components/ui';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
const H1 = 'margin:0;line-height:1.15;font-weight:600;letter-spacing:-0.03em';
const SUB = 'margin:6px 0 0;color:#5E6673;font-size:15px;line-height:1.45';
type Visit = { day: string; time: string; staff: string; services: string } | null;

export function ReviewView({ token, head, visit }: { token: string; head: SalonHead; visit: Visit }) {
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const home = useRef<() => void>(() => {});
  useEffect(() => { if (!done) return; window.scrollTo(0, 0); document.querySelector('.acct-scroll')?.scrollTo(0, 0); }, [done]);
  const submit = async () => {
    if (busy) return;
    if (!stars) { setError('Choose a star rating.'); return; }
    setBusy(true);
    try { const r = await submitReview(token, { stars, text }); if (r.error) setError(r.error); else { setDone(true); setError(''); } }
    catch { setError('Something went wrong. Please try again.'); } finally { setBusy(false); }
  };
  const actions = (stack: boolean) => {
    const fit = stack ? ';flex:0 0 auto;width:100%' : ';flex:1 1 140px';
    if (!done) return <button onClick={submit} disabled={busy} style={S(BLACK + fit + dim(busy))}>{busy ? 'Sending…' : 'Submit review'}</button>;
    return (<>
      <Link href={`/b/${head.slug}/book`} style={S(BLACK + fit + ';text-decoration:none')}>Book again</Link>
      <button type="button" className="ghost" onClick={() => home.current()} style={S(OUTLINE + fit)}>Back to {head.name}</button>
    </>);
  };
  return (
    <AcctFrame slug={head.slug} salon={head.name} area={head.area} action={<HeadPill open={head.open} />} homeRef={home} onClickCapture={leaveOnLink}
      bar={<>
        {!!error && <div style={S('flex:1 1 100%')}><FieldError>{error}</FieldError></div>}
        {actions(false)}
      </>}>
      <div className="acct-cols">
        <div key={done ? 'done' : 'form'} className={'acct-main bk-scroll' + (done ? ' bk-slide-f' : '')}>
          <div>
            <h1 className="mg-h1" style={S(H1)}>{done ? 'Thank you' : 'How was your visit?'}</h1>
            <p style={S(SUB)}>{done ? `Your review has been sent to the team at ${head.name}.` : 'Your review helps other clients and helps us improve.'}</p>
          </div>
          {!done && (
            <section style={S(SIDE_CARD)}>
              <div style={S('display:flex;flex-direction:column;gap:6px')}>
                <div role="group" aria-label="Rating" style={S('display:flex;gap:2px;margin-left:-8px')}>
                  {[1, 2, 3, 4, 5].map((k) => <button key={k} onClick={() => { setStars(k); setError(''); }} aria-label={k + (k === 1 ? ' star' : ' stars')} aria-pressed={stars === k} style={S('width:52px;height:52px;padding:0;border-radius:999px;border:0;background:transparent;font-size:36px;line-height:1;color:' + (k <= stars ? '#E8A317' : '#D5D9E0'))}>★</button>)}
                </div>
                <span style={S('font-size:14px;color:#5E6673')}>{LABELS[stars] || 'Tap a star'}</span>
              </div>
              <LabelledField id="rv-t" label="Tell us more (optional)"><textarea id="rv-t" className="bkf" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="What went well? What could be better?" style={S(TEXTAREA + ';resize:none')} /></LabelledField>
            </section>
          )}
        </div>
        <aside className={'acct-aside' + (done ? ' only-d' : '')} aria-label="Your visit" style={S('position:sticky;top:24px')}>
          <div key={done ? 'done' : 'form'} className={done ? 'enter' : undefined} style={S(SIDE_CARD)}>
            <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{done ? 'Book your next visit' : 'Your visit'}</h2>
            {!done && visit && <CardRows>
              <CardRow label="When">{visit.day + ', ' + visit.time}</CardRow>
              {!!visit.staff && <CardRow label="With">{visit.staff}</CardRow>}
              {!!visit.services && <CardRow label="Services">{visit.services}</CardRow>}
            </CardRows>}
            <div className="only-d">
              {!!error && <FieldError>{error}</FieldError>}
              <div style={S('display:flex;flex-direction:column;gap:10px')}>{actions(true)}</div>
            </div>
          </div>
        </aside>
      </div>
    </AcctFrame>
  );
}
