'use client';
// What floats over the computer calendar's grid: the details while hovering, and the question after a drag.
import { useEffect, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { BLOCK_KINDS, dayInfo, fmtMin } from '@/lib/cal';
import type { Place } from '@/lib/cal-move';
import { dollars } from '@/lib/format';
import { duration } from '@/lib/display';
import { firstName } from '@/lib/people';
import { BLACK, Chip, FieldError, OUTLINE, SwitchRow, dim } from '@/components/ui';
import { placeBooking } from './actions';
import { noteTone, spanText, type CalBk } from './calUi';
import { S } from './pickers';
import type { useCalendar } from './useCalendar';

/** An appointment being dragged (or stretched), and where it would land. `why` says why it cannot go there. */
export type Drag = { b: CalBk; kind: 'move' | 'size'; to: Place; why: string };
export const placeOf = (b: CalBk): Place => ({ staffId: b.staffId, dayYmd: b.dayYmd, start: b.start, end: b.end, gaps: b.gaps });
export const kindName = (k: string) => BLOCK_KINDS.find((x) => x[0] === k)?.[1] ?? 'Blocked';

const CARD_W = 300, GAP = 10, EDGE = 12;

/** The details of an appointment while the pointer rests on it. */
export function HoverCard({ b, v, staff, box }: { b: CalBk; v: ReturnType<ReturnType<typeof useCalendar>['vm']>; staff: string; box: DOMRect }) {
  const el = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(box.top);
  useLayoutEffect(() => { setTop(Math.max(EDGE, Math.min(box.top, window.innerHeight - (el.current?.offsetHeight ?? 0) - EDGE))); }, [box, b]);
  // Beside the appointment, on whichever side has room.
  const left = box.right + GAP + CARD_W <= window.innerWidth - EDGE ? box.right + GAP : box.left - GAP - CARD_W >= EDGE ? box.left - GAP - CARD_W : Math.max(EDGE, window.innerWidth - CARD_W - EDGE);
  const row = (a: string, t: ReactNode) => <div style={S('display:flex;justify-content:space-between;gap:16px;font-size:13.5px')}><span style={S('color:#5E6673;flex:0 0 auto')}>{a}</span><span style={S('text-align:right;min-width:0;overflow-wrap:anywhere')}>{t}</span></div>;
  return (
    <div ref={el} role="tooltip" className="fade-in" style={S('position:fixed;left:' + left + 'px;top:' + top + 'px;width:' + CARD_W + 'px;z-index:900;box-sizing:border-box;padding:16px;border:1px solid #E6E8EC;border-radius:18px;background:#FFFFFF;color:#0E1116;box-shadow:0 18px 44px -14px rgba(14,17,22,.28);pointer-events:none;display:flex;flex-direction:column;gap:8px')}>
      <div style={S('display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:2px')}>
        <span style={S('font-size:15.5px;font-weight:600;letter-spacing:-0.01em;min-width:0;overflow-wrap:anywhere')}>{b.client}</span><Chip tone={v.status.tone}>{v.status.label}</Chip>
      </div>
      {row('Time', v.time)}
      {!!v.wait && row('Processing', v.wait)}
      {row('With', staff)}
      {row('Services', b.services)}
      {b.seriesId && row('Repeats', 'Yes')}
      {row('Total', dollars(b.priceCents) + (b.paid ? ', paid' : ''))}
      {b.forms && <div style={S(noteTone(b.forms.level === 'alert' ? 'red' : 'amber'))}>{b.forms.text}</div>}
      {b.notes && <div style={S('border-top:1px solid #EEF0F3;padding-top:10px;font-size:13.5px;line-height:1.45;color:#4A525E;white-space:pre-wrap;overflow-wrap:anywhere;max-height:130px;overflow:hidden')}>{b.notes}</div>}
    </div>
  );
}

/** "Move to 2:30pm with Luna?" A slip of the mouse must not move a real client, so every drag ends here. */
export function MoveAsk({ d, staffName, onClose, onDone }: { d: Drag; staffName: (id: string) => string; onClose: () => void; onDone: (note: string) => void }) {
  const { b, to } = d, size = d.kind === 'size', from = placeOf(b), first = (id: string) => firstName(staffName(id), '');
  const newDay = to.dayYmd !== b.dayYmd, newStaff = to.staffId !== b.staffId, newTime = newDay || to.start !== b.start;
  // A longer or shorter visit starts at the same time, and someone who is already here knows: there is nothing to tell them.
  const canTell = !!b.canTell && !size && ['pending', 'confirmed'].includes(b.status);
  const [tell, setTell] = useState(canTell && newTime);
  const [err, setErr] = useState('');
  const [busy, start] = useTransition();
  const shut = () => { if (!busy) onClose(); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') shut(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  // Tab stays inside the box, and focus goes back to where it was.
  const box = useRef<HTMLDivElement>(null), go = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    go.current?.focus({ preventScroll: true });
    return () => { if (was?.isConnected) was.focus({ preventScroll: true }); };
  }, []);
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const f = [...(box.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])], i = f.indexOf(document.activeElement as HTMLElement);
    if (!f.length) return;
    e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  };
  const save = () => start(async () => {
    setErr('');
    try {
      const r = await placeBooking(b.id, { staffId: to.staffId, dayYmd: to.dayYmd, startMin: to.start, durMin: to.end - to.start }, tell);
      if (r.error) setErr(r.error); else onDone(r.note ?? 'Saved');
    } catch { setErr('That did not save. Check your connection and try again.'); }
  });
  const title = size ? 'Make it ' + duration(to.end - to.start) + '?' : 'Move to ' + (newDay ? dayInfo(to.dayYmd).short + ', ' : '') + fmtMin(to.start) + (newDay && !newStaff ? '' : ' with ' + first(to.staffId)) + '?';
  const say = (p: Place) => (newDay ? dayInfo(p.dayYmd).short + ', ' : '') + spanText(p.start, p.end) + (size ? ' (' + duration(p.end - p.start) + ')' : ' with ' + first(p.staffId));
  const line = (a: string, t: string, bold: boolean) => <div style={S('display:flex;gap:12px;font-size:14px')}><span style={S('flex:0 0 40px;color:#5E6673')}>{a}</span><span style={S('min-width:0;font-weight:' + (bold ? 600 : 400))}>{t}</span></div>;
  return (
    <div data-layer="fade" onClick={shut} style={S('position:fixed;inset:0;z-index:1000;background:rgba(14,17,22,0.35);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;color:#0E1116')}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="move-q" onClick={(e) => e.stopPropagation()} onKeyDown={trap} style={S('width:100%;max-width:420px;box-sizing:border-box;background:#FFFFFF;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:16px')}>
        <div>
          <h2 id="move-q" style={S('margin:0;font-size:22px;font-weight:600;letter-spacing:-0.02em')}>{title}</h2>
          <p style={S('margin:6px 0 0;color:#5E6673;font-size:14.5px;overflow-wrap:anywhere')}>{b.client + ', ' + b.services}</p>
        </div>
        <div style={S('display:flex;flex-direction:column;gap:8px;padding:14px 16px;border-radius:16px;background:#F4F5F7')}>{line('From', say(from), false)}{line('To', say(to), true)}</div>
        {canTell && <SwitchRow id="move-tell" title={'Tell ' + firstName(b.client, 'the client') + (newTime ? ' about the new time' : ' about the change')} on={tell} toggle={() => setTell(!tell)} last />}
        {b.seriesId && <p style={S('margin:0;color:#5E6673;font-size:13.5px')}>Only this date changes. The other dates it repeats on stay as they are.</p>}
        {!!err && <FieldError>{err}</FieldError>}
        <div style={S('display:flex;gap:10px')}>
          <button onClick={shut} disabled={busy} style={S(OUTLINE + dim(busy))}>Cancel</button>
          <button ref={go} onClick={save} disabled={busy} aria-busy={busy} style={S(BLACK + dim(busy))}>{size ? (busy ? 'Saving' : 'Save') : busy ? 'Moving' : 'Move'}</button>
        </div>
      </div>
    </div>
  );
}
