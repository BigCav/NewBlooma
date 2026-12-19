'use client';
// Picking a day and a time, drawn once: the row of days and the grid of times under it. The dashboard's booking wizards, the client
// "Book appointment" panel, the public booking page and the Manage page's reschedule all use these, so a day and a time look the same everywhere.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { S } from '@/app/(dash)/calendar/s';
import { clock12 } from '@/lib/display';

export type PickDay = { ymd: string; abbr: string; num: string | number; month: string; full: string; closed: boolean };

const dayCss = (on: boolean, closed: boolean, width: number) =>
  `flex:0 0 ${width}px;height:76px;box-sizing:border-box;padding:0;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:inherit;border:1px solid ${on ? '#0E1116' : '#E6E8EC'};background:${on ? '#0E1116' : closed ? '#F4F5F7' : '#FFFFFF'};color:${on ? '#FFFFFF' : closed ? '#8A93A0' : '#0E1116'};cursor:${closed && !on ? 'default' : 'pointer'};opacity:1`;

/**
 * A scrolling row of days. A closed day is greyed out; by default it cannot be picked, but pass pickClosed where choosing it should
 * explain why there are no times (the public pages say "We are closed on Sundays").
 */
export function DayStrip(props: {
  days: PickDay[]; selected: string; onPick: (ymd: string) => void; width?: number; pickClosed?: boolean; label?: string; labelledBy?: string;
  /** On a computer: whole days only, as many as fit, with arrows to step a page at a time (no scrollbar, no day cut in half). */
  paged?: boolean;
}) {
  if (props.paged) return <PagedDays {...props} />;
  return <ScrollDays {...props} />;
}

const dayButton = (d: PickDay, on: boolean, width: number | null, pickClosed: boolean | undefined, onPick: (ymd: string) => void) => {
  const sub = on ? '#D5D9E0' : d.closed ? '#8A93A0' : '#5E6673';
  const css = dayCss(on, d.closed, width ?? 0) + (width === null ? ';flex:1 1 0;min-width:0' : '');
  return (
    <button key={d.ymd} onClick={() => { if (!d.closed || pickClosed) onPick(d.ymd); }} disabled={d.closed && !pickClosed} aria-pressed={on} aria-label={d.full + (d.closed ? ', closed' : '')} style={S(css)}>
      <span style={S(`font-size:13px;color:${sub}`)}>{d.abbr}</span>
      <span style={S('font-size:16px;font-weight:600')}>{d.num}</span>
      <span style={S(`font-size:12px;color:${sub}`)}>{d.month.slice(0, 3)}</span>
    </button>
  );
};

const ARROW = (dir: 'l' | 'r') => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={dir === 'l' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg>;
const arrowCss = (off: boolean) => `flex:0 0 40px;width:40px;height:40px;align-self:center;padding:0;border-radius:999px;border:1px solid #E6E8EC;background:#FFFFFF;color:#0E1116;display:flex;align-items:center;justify-content:center;cursor:${off ? 'default' : 'pointer'};opacity:${off ? 0.35 : 1}`;

function PagedDays({ days, selected, onPick, width = 84, pickClosed, label, labelledBy }: { days: PickDay[]; selected: string; onPick: (ymd: string) => void; width?: number; pickClosed?: boolean; label?: string; labelledBy?: string }) {
  const row = useRef<HTMLDivElement>(null);
  const [per, setPer] = useState(7);
  const [start, setStart] = useState(0);
  const moved = useRef(false);
  // As many whole days as fit at the usual day width, measured before the first paint and again whenever the space changes.
  useLayoutEffect(() => {
    const el = row.current; if (!el) return;
    const fit = () => setPer(Math.max(1, Math.floor((el.clientWidth + 8) / (Math.min(width, 76) + 8))));
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  // The page that holds the chosen day, whenever the day or the page size changes.
  const at = Math.max(0, days.findIndex((d) => d.ymd === selected));
  useLayoutEffect(() => {
    if (at >= start && at < start + per) return;
    setStart(Math.floor(at / per) * per);
  }, [at, per]); // eslint-disable-line react-hooks/exhaustive-deps
  const first = Math.min(start, Math.max(0, days.length - per));
  const shown = days.slice(first, first + per);
  const go = (n: number) => { moved.current = true; setStart(Math.max(0, Math.min(days.length - 1, first + n * per))); };
  const atStart = first <= 0, atEnd = first + per >= days.length;
  return (
    <div role="group" aria-label={labelledBy ? undefined : label ?? 'Day'} aria-labelledby={labelledBy} style={S('display:flex;align-items:stretch;gap:10px;flex:0 0 auto')}>
      <button type="button" className="ghost" onClick={() => go(-1)} disabled={atStart} aria-label="Earlier days" style={S(arrowCss(atStart))}>{ARROW('l')}</button>
      <div ref={row} style={S('flex:1 1 auto;min-width:0;display:flex')}>
        <div key={first} className={moved.current ? 'tab-in' : undefined} style={S('flex:1 1 auto;min-width:0;display:flex;gap:8px')}>
          {shown.map((d) => dayButton(d, selected === d.ymd, null, pickClosed, onPick))}
        </div>
      </div>
      <button type="button" className="ghost" onClick={() => go(1)} disabled={atEnd} aria-label="Later days" style={S(arrowCss(atEnd))}>{ARROW('r')}</button>
    </div>
  );
}

function ScrollDays({ days, selected, onPick, width = 60, pickClosed, label, labelledBy }: {
  days: PickDay[]; selected: string; onPick: (ymd: string) => void; width?: number; pickClosed?: boolean; label?: string; labelledBy?: string;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const firstRun = useRef(true);
  useEffect(() => {
    const el = strip.current?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (!el || !strip.current) return;
    const box = strip.current, left = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: firstRun.current ? 'auto' : 'smooth' });
    firstRun.current = false;
  }, [selected]);
  return (
    <div ref={strip} role="group" className="hscroll" aria-label={labelledBy ? undefined : label ?? 'Day'} aria-labelledby={labelledBy} style={S('display:flex;gap:8px;overflow-x:auto;flex:0 0 auto;padding-bottom:2px')}>
      {days.map((d) => {
        const on = selected === d.ymd;
        const sub = on ? '#D5D9E0' : d.closed ? '#8A93A0' : '#5E6673';
        return (
          <button key={d.ymd} onClick={() => { if (!d.closed || pickClosed) onPick(d.ymd); }} disabled={d.closed && !pickClosed} aria-pressed={on} aria-label={d.full + (d.closed ? ', closed' : '')} style={S(dayCss(on, d.closed, width))}>
            <span style={S(`font-size:13px;color:${sub}`)}>{d.abbr}</span>
            <span style={S('font-size:16px;font-weight:600')}>{d.num}</span>
            <span style={S(`font-size:12px;color:${sub}`)}>{d.month.slice(0, 3)}</span>
          </button>
        );
      })}
    </div>
  );
}

const slotCss = (on: boolean, ok: boolean, current: boolean) =>
  `width:100%;height:44px;padding:0;border-radius:16px;font-size:14px;font-weight:500;font-family:inherit;border:1px solid ${on ? '#0E1116' : ok ? (current ? '#5E6673' : '#E6E8EC') : '#EEF0F3'};background:${on ? '#0E1116' : ok ? '#FFFFFF' : '#F4F5F7'};color:${on ? '#FFFFFF' : ok ? '#0E1116' : '#8A93A0'}${ok ? ';cursor:pointer' : ';text-decoration:line-through;cursor:default'}`;

/** The times of a day (minutes after midnight). A time that cannot be booked is struck through; `current` marks the time a booking already has. */
export function TimeGrid({ times, selected, onPick, cols = 'repeat(4,minmax(0,1fr))', current, label, labelledBy }: {
  times: { min: number; ok: boolean }[]; selected: number | null; onPick: (min: number) => void; cols?: string; current?: number | null; label?: string; labelledBy?: string;
}) {
  return (
    <div role="group" aria-label={labelledBy ? undefined : label ?? 'Time'} aria-labelledby={labelledBy} style={S(`display:grid;grid-template-columns:${cols};gap:8px`)}>
      {times.map(({ min, ok }) => {
        const on = selected === min && ok;
        const isCurrent = current === min;
        return (
          <button key={min} onClick={() => { if (ok) onPick(min); }} disabled={!ok} aria-pressed={on} aria-label={clock12(min) + (ok ? '' : ', unavailable') + (isCurrent ? ', your current time' : '')} style={S(slotCss(on, ok, isCurrent))}>{clock12(min)}</button>
        );
      })}
    </div>
  );
}
