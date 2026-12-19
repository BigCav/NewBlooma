'use client';
// Pieces the first booking step and its loading screen share, so the loading screen can draw the very same cards, total and category row
// the step will show, in the same places: when the step arrives nothing moves or changes, it only becomes tappable.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/ui';
import { duration, plural } from '@/lib/display';
import { S } from '../../../(dash)/calendar/pickers';
import { TICK_ON } from '../../../(dash)/calendar/wizardUi';

export type PickSvc = { id: string; name: string; desc: string; cat: string; dur: number };

const PLUS = <span aria-hidden="true" style={S('flex:0 0 22px;width:22px;height:22px;border-radius:999px;border:1.5px solid #D5D9E0;box-sizing:border-box;display:flex;align-items:center;justify-content:center')}><Icon name="plus" size={12} color="#0E1116" /></span>;

/** A white rounded card, as on the salon's page; picked ones turn solid black like a picked day or time.
 *  pop: the tick pops in. Only when the customer taps it, never for a service that arrives already picked. */
export function SvcPick({ s, price, on, extra = false, wide, pop, onToggle }: { s: PickSvc; price: string; on: boolean; extra?: boolean; wide: boolean; pop: boolean; onToggle?: () => void }) {
  const grey = on ? '#C9CED6' : '#5E6673';
  const card = 'transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease),border-color var(--t-fast) var(--ease),transform var(--t-fast) var(--ease);display:flex;align-items:flex-start;gap:12px;width:100%;box-sizing:border-box;padding:' + (wide ? '18px 20px' : '16px') + ';border-radius:18px;font:inherit;text-align:left;cursor:pointer;border:1px solid ' + (on ? '#0E1116' : '#E6E8EC') + ';background:' + (on ? '#0E1116' : '#FFFFFF') + ';color:' + (on ? '#FFFFFF' : '#0E1116');
  return (
    <button id={'svc-' + s.id} type="button" onClick={onToggle} tabIndex={onToggle ? undefined : -1} aria-pressed={on} aria-label={`${s.name}, ${extra ? 'add ' : ''}${duration(s.dur)}, ${price}`} className="s-card" style={S(card)}>
      <span style={S('flex:1 1 auto;min-width:0;display:flex;flex-direction:column')}>
        <span style={S('display:flex;align-items:flex-start;gap:12px')}>
          <span style={S('flex:1 1 auto;min-width:0;display:flex;flex-direction:column')}>
            <span style={S('font-size:15px;font-weight:500;line-height:1.35;overflow-wrap:anywhere')}>{s.name}</span>
            {!!s.desc && <span style={S('margin-top:3px;font-size:13.5px;line-height:1.4;overflow-wrap:anywhere;color:' + grey)}>{s.desc}</span>}
          </span>
          {on ? <span className={pop ? 'tp-pop' : undefined} style={S('display:flex;flex:0 0 auto')}>{TICK_ON}</span> : PLUS}
        </span>
        <span style={S('margin-top:8px;display:flex;align-items:baseline;justify-content:space-between;gap:12px')}>
          <span style={S('font-size:13.5px;color:' + grey)}>{s.dur > 0 ? (extra ? '+' : '') + duration(s.dur) : ''}</span>
          <span style={S('flex:0 0 auto;font-size:15px;font-weight:600')}>{(extra ? '+' : '') + price}</span>
        </span>
      </span>
    </button>
  );
}

/** The running total above Continue: slides open when a first service is picked, and the price counts to its new value. */
export function SummaryBar({ open, count, dur, cents, money }: { open: boolean; count: number; dur: number; cents: number; money: (c: number) => string }) {
  const last = useRef({ count, dur, cents });
  if (open) last.current = { count, dur, cents };
  const shown = last.current;
  const [price, setPrice] = useState(shown.cents);
  const from = useRef(shown.cents);
  useEffect(() => {
    const to = shown.cents, start = from.current;
    if (start === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { from.current = to; setPrice(to); return; }
    const whole = start % 100 === 0 && to % 100 === 0;
    const t0 = performance.now(); let raf = 0;
    const tick = (t: number) => {
      // A frame's time can be a little before the moment the count started, so it is held at the start: never below it.
      const k = Math.max(0, Math.min(1, (t - t0) / 260)), e = 1 - Math.pow(1 - k, 3);
      const v = start + (to - start) * e;
      // Whole-dollar prices count in whole dollars; only a price that really has cents shows them on the way.
      setPrice(whole ? Math.round(v / 100) * 100 : Math.round(v));
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = to; };
  }, [shown.cents]);
  return (
    <div aria-hidden={!open} style={S('display:grid;transition:grid-template-rows var(--t-base) var(--ease),opacity var(--t-base) var(--ease),margin var(--t-base) var(--ease);grid-template-rows:' + (open ? '1fr' : '0fr') + ';opacity:' + (open ? 1 : 0) + ';margin-bottom:' + (open ? '0' : '-12px'))}>
      <div style={S('overflow:hidden;min-height:0')}>
        <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px')}>
          <span style={S('color:#5E6673;font-size:14px')}>{plural(shown.count, 'service') + ', ' + duration(shown.dur)}</span>
          <span style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em;font-variant-numeric:tabular-nums')}>{money(price)}</span>
        </div>
      </div>
    </div>
  );
}


/** What the salon's page already knows when a service or Book now is tapped, kept for the loading screen so it can show the real menu. */
export type Pre = { slug: string; cats: string[]; services: (PickSvc & { price: string })[]; addons?: (PickSvc & { price: string; parents: string[] })[] };
export function savePre(v: Pre) { try { sessionStorage.setItem('bk-pre', JSON.stringify(v)); } catch { /* private mode */ } }
export function readPre(slug: string): Pre | null {
  try { const v = JSON.parse(sessionStorage.getItem('bk-pre') ?? 'null') as Pre | null; return v && v.slug === slug && Array.isArray(v.services) ? v : null; } catch { return null; }
}

/** The extras to show under category c: those that go with a picked service, each under the first category that holds a picked service it goes with. */
export function extrasFor<A extends { parents: string[] }>(c: string, cats: string[], services: { id: string; cat: string }[], addons: A[], sel: string[]): A[] {
  const groups = (cats.length ? cats : ['']).map((g) => ({ c: g, list: services.filter((s) => !cats.length || s.cat === g) })).filter((g) => g.list.length);
  const gi = groups.findIndex((x) => x.c === c);
  return addons.filter((a) => a.parents.some((id) => sel.includes(id)) && groups.findIndex((x) => x.list.some((v) => sel.includes(v.id) && a.parents.includes(v.id))) === gi);
}
/** "Add an extra" and its cards, under a category. */
export function ExtrasBlock({ wide, children }: { wide: boolean; children: ReactNode }) {
  return <div role="group" aria-label="Extras" style={S('display:flex;flex-direction:column;gap:10px;margin-top:8px')}><h3 style={S('margin:0 0 2px;font-size:' + (wide ? 18 : 16) + 'px;font-weight:600;letter-spacing:-0.01em;scroll-margin-top:8px')}>Add an extra</h3>{children}</div>;
}
