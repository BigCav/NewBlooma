'use client';
import { useEffect, useRef, useState } from 'react';
import { sendClientReply } from './actions';
import { S } from '@/app/(dash)/calendar/pickers';
import { BLACK, FieldError, TEXTAREA, dim } from '@/components/ui';
import { AcctFrame, HeadPill, SIDE_CARD } from '@/app/b/[slug]/account/Frame';
import type { SalonHead } from '@/lib/salon-head';

type Msg = { mine: boolean; text: string; at: string };
export function ReplyView({ token, head, first, context, thread }: { token: string; head: SalonHead; first: string; context: string; thread: Msg[] }) {
  const [msgs, setMsgs] = useState(thread); const [text, setText] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const ready = text.trim().length > 0;
  const salon = head.name;
  useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }, [msgs.length]);
  const send = async () => {
    const t = text.trim(); if (!t) { setError('Write a message first.'); return; }
    setBusy(true); setError('');
    const r = await sendClientReply(token, t).catch(() => ({ error: 'Something went wrong. Please try again.' } as { error?: string; ok?: boolean }));
    setBusy(false);
    if (r.error) { setError(r.error); return; }
    setMsgs([...msgs, { mine: false, text: t, at: 'Just now' }]); setText('');
  };
  const send_ = (stack: boolean) => <button onClick={send} disabled={busy || !ready} aria-disabled={!ready} style={S(BLACK + (stack ? ';flex:0 0 auto;width:100%' : ';flex:1 1 140px') + ';transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease)' + (!ready ? ';background:#E6E8EC;color:#8A93A0;cursor:default' : dim(busy)))}>{busy ? 'Sending…' : 'Send reply'}</button>;
  return (
    <AcctFrame slug={head.slug} salon={salon} area={head.area} action={<HeadPill open={head.open} />} bar={send_(false)}>
      <div className="acct-cols">
        <div className="acct-main bk-scroll">
          <div>
            <h1 className="mg-h1" style={S('margin:0;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>Hi {first}</h1>
            {!!context && <p style={S('margin:6px 0 0;color:#5E6673;font-size:15px;line-height:1.45')}>{context}</p>}
          </div>
          <section style={S(SIDE_CARD)} aria-label="Conversation">
            <ul ref={listRef} aria-label="Messages" style={{ margin: 0, padding: '2px 4px 2px 0', listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 'min(52dvh, 460px)', overflowY: 'auto', overscrollBehavior: 'contain' }}>
              {msgs.map((m, k) => (
                <li key={k} className={k >= thread.length ? 'card-in' : undefined} style={{ display: 'flex', justifyContent: m.mine ? 'flex-start' : 'flex-end' }}>
                  <span style={{ display: 'block', maxWidth: '86%', flex: '0 0 auto' }}>
                    <span style={{ display: 'block', padding: '10px 14px', borderRadius: 18, overflowWrap: 'break-word', whiteSpace: 'pre-wrap', background: m.mine ? '#F4F5F7' : '#0E1116', color: m.mine ? '#0E1116' : '#FFFFFF' }}>{m.text}</span>
                    <span style={{ display: 'block', marginTop: 4, fontSize: 12, color: '#5E6673', textAlign: m.mine ? 'left' : 'right' }}>{m.mine ? salon : 'You'}, {m.at}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside className="acct-aside" style={S('position:sticky;top:24px')}>
          <div style={S(SIDE_CARD)}>
            <label htmlFor="reply" style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Your reply</label>
            <textarea id="reply" value={text} onChange={(e) => { setText(e.target.value); setError(''); }} rows={4} maxLength={600} placeholder="Write a reply" style={S(TEXTAREA + ';resize:none')} />
            {!!error && <FieldError>{error}</FieldError>}
            <div className="only-d">{send_(true)}</div>
          </div>
        </aside>
      </div>
    </AcctFrame>
  );
}
