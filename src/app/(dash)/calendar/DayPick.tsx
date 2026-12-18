'use client';
// Today, and the date as a button that opens a month to jump to any day. Computer calendar only (the phone has its strip of days).
import { useEffect, useRef, useState } from 'react';
import { MONTHS_FULL, addDaysYmd, dayInfo, weekStartOf } from '@/lib/cal';
import { Icon, OUTLINE_SM, dim } from '@/components/ui';
import { S } from './pickers';

const shiftMonth = (ym: string, n: number) => { const d = new Date(ym + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };

export function DayPick({ day, today, label, week, closed, onPick }: { day: string; today: string; label: string; week: boolean; closed: (ymd: string) => boolean; onPick: (ymd: string) => void }) {
  const [open, setOpen] = useState(false);
  const [ym, setYm] = useState(day.slice(0, 7));
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', key); };
  }, [open]);
  const pick = (d: string) => { setOpen(false); trigger.current?.focus({ preventScroll: true }); if (d !== day) onPick(d); };
  // Always six weeks, so the box keeps its height from month to month.
  const first = weekStartOf(ym + '-01'), cells = Array.from({ length: 42 }, (_, i) => addDaysYmd(first, i));
  const wk = weekStartOf(day), here = week ? weekStartOf(today) === wk : day === today;
  const arrow = (n: number, text: string) => (
    <button className="ghost" onClick={() => setYm(shiftMonth(ym, n))} aria-label={text} style={S('flex:0 0 36px;width:36px;height:36px;border:0;border-radius:999px;background:transparent;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0')}>
      <Icon name="next" size={18} color="#0E1116" w={1.8} style={n < 0 ? { transform: 'rotate(180deg)' } : undefined} />
    </button>
  );
  return (<>
    <button className="ghost" onClick={() => onPick(today)} disabled={here} style={S(OUTLINE_SM + dim(here))}>Today</button>
    <div ref={root} style={S('position:relative;min-width:0')}>
      <button ref={trigger} className="ghost" onClick={() => { setYm(day.slice(0, 7)); setOpen(!open); }} aria-haspopup="dialog" aria-expanded={open} aria-label={label + '. Pick a date'} style={S('display:flex;align-items:center;gap:6px;max-width:100%;height:40px;box-sizing:border-box;padding:0 12px;border:0;border-radius:999px;background:transparent;font:inherit;color:#0E1116;cursor:pointer')}>
        <span style={S('font-size:16px;font-weight:600;letter-spacing:-0.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>{label}</span><Icon name="down" size={16} color="#5E6673" decorative />
      </button>
      {open && (
        <div role="dialog" aria-label="Pick a date" className="mo-pop" style={S('position:absolute;left:0;top:48px;z-index:20;width:316px;box-sizing:border-box;padding:14px;border:1px solid #E6E8EC;border-radius:16px;background:#FFFFFF;box-shadow:0 18px 44px -14px rgba(14,17,22,.28)')}>
          <div style={S('display:flex;align-items:center;justify-content:space-between;margin-bottom:8px')}>
            {arrow(-1, 'Previous month')}<span aria-live="polite" style={S('font-size:15px;font-weight:600')}>{MONTHS_FULL[Number(ym.slice(5)) - 1] + ' ' + ym.slice(0, 4)}</span>{arrow(1, 'Next month')}
          </div>
          <div style={S('display:grid;grid-template-columns:repeat(7,1fr);row-gap:2px;justify-items:center')}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} aria-hidden="true" style={S('height:26px;font-size:12px;color:#5E6673;display:flex;align-items:center')}>{d}</span>)}
            {cells.map((d) => {
              const on = week ? weekStartOf(d) === wk : d === day, out = d.slice(0, 7) !== ym, shut = closed(d);
              return (
                <button key={d} className={on ? undefined : 'ghost'} onClick={() => pick(d)} aria-current={d === today ? 'date' : undefined} aria-pressed={on} aria-label={dayInfo(d).full + (shut ? ', closed' : '')}
                  style={S('width:38px;height:38px;padding:0;box-sizing:border-box;border:' + (d === today ? '1.5px solid #5B3DF5' : '0') + ';border-radius:999px;font:inherit;font-size:14px;cursor:pointer;font-weight:' + (on || d === today ? 600 : 400) + ';background:' + (on ? '#0E1116' : 'transparent') + ';color:' + (on ? '#FFFFFF' : out || shut ? '#8A93A0' : '#0E1116'))}>{Number(d.slice(8))}</button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  </>);
}
