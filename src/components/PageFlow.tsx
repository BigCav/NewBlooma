'use client';
import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { S } from '@/app/(dash)/calendar/s';

/* ---------- A flow as a full page on a computer ----------
   New appointment, checkout and new sale open on a computer the way the client's booking does: a full grey page, the steps on the left
   and a white card on the right with what is chosen so far, the total and the main button. On a phone (and for every other flow) they stay
   the step-by-step sheet. PageFlow marks the sheet it sits in, so the stylesheet can widen it (see "Flows as a page" in globals.css). */
type PageCfg = { name: string; card: string; sub?: ReactNode };
const PageCtx = createContext<PageCfg | null>(null);
/** The page's set-up when this flow shows as a page (a computer), otherwise null. */
export const usePage = () => useContext(PageCtx);

export function PageFlow({ name, card, sub, children }: { name: string; card: string; sub?: ReactNode; children: ReactNode }) {
  // A computer is known only in the browser. This is set before the first paint, so the page never shows as a sheet first.
  const [wide, setWide] = useState(false);
  const mark = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useLayoutEffect(() => {
    if (!wide) return;
    const el = mark.current?.closest('.sheet') ?? mark.current?.closest('[role="dialog"]');
    if (!el) return;
    el.classList.add('sheet-page');
    // Taken off a frame later, not straight away: when the flow closes, the closing copy of the sheet is made just after this runs,
    // and without the class it would show the old narrow side panel for a moment.
    return () => { requestAnimationFrame(() => { if (el.isConnected && !el.querySelector('.ss-page')) el.classList.remove('sheet-page'); }); };
  }, [wide]);
  return <PageCtx.Provider value={wide ? { name, card, sub } : null}><span ref={mark} hidden />{children}</PageCtx.Provider>;
}

/** A label and its value in the page's side card, with a line above, like the Your booking card at checkout. */
export function CardRow({ label, children, big }: { label: ReactNode; children: ReactNode; big?: boolean }) {
  return (
    <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:' + (big ? 14 : 12) + 'px 0;border-top:1px solid #EEF0F3')}>
      <dt style={S('color:#5E6673;min-width:0')}>{label}</dt>
      <dd style={S('margin:0;text-align:right;overflow-wrap:anywhere;' + (big ? 'font-size:22px;font-weight:600;letter-spacing:-0.02em;white-space:nowrap' : 'font-weight:500'))}>{children}</dd>
    </div>
  );
}
/** One chosen item in the side card: its name and length on the left, its price on the right. */
export function CardItem({ name, sub, price }: { name: ReactNode; sub?: ReactNode; price: ReactNode }) {
  return (
    <li style={S('display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #EEF0F3')}>
      <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:14.5px;font-weight:600;overflow-wrap:anywhere')}>{name}</span>{sub != null && <span style={S('display:block;font-size:13px;color:#5E6673')}>{sub}</span>}</span>
      <span style={S('flex:0 0 auto;font-size:14.5px;font-weight:600')}>{price}</span>
    </li>
  );
}
/** The side card's list of chosen items. */
export const CardList = ({ children }: { children: ReactNode }) => <ul style={S('margin:0;padding:0;list-style:none;display:flex;flex-direction:column')}>{children}</ul>;
/** The side card's label and value rows. */
export const CardRows = ({ children }: { children: ReactNode }) => <dl style={S('margin:0;display:flex;flex-direction:column')}>{children}</dl>;

