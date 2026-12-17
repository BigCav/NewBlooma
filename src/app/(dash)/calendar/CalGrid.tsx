'use client';
// The computer calendar's grid, for the day (a column per team member) and the week (a column per day). Click an empty time to book it,
// drag an appointment somewhere else, drag its bottom edge to change its length, hover to see the details. Nothing moves until the
// person says yes in the box that follows a drag (MoveAsk).
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointer, type ReactNode } from 'react';
import { dayInfo, fmtMin } from '@/lib/cal';
import { SNAP, moveProblem, samePlace, slotAt, snapTo, workWindow, type Movable, type MoveWorld, type Place } from '@/lib/cal-move';
import { duration } from '@/lib/display';
import { busyParts, gapsOf, hit, resizeLines, waitsOf } from '@/lib/gaps';
import { firstName } from '@/lib/people';
import { Avatar, Icon } from '@/components/ui';
import { HATCH, spanText, type CalBk, type Props } from './calUi';
import { HoverCard, MoveAsk, kindName, placeOf, type Drag } from './calPopups';
import { S } from './pickers';
import type { useCalendar } from './useCalendar';

type Col = { key: string; staffId: string; ymd: string };
type Moved = { id: string; from: Place; to: Place };

const CHECK = <Icon name="tick" size={10} color="#FFFFFF" w={3.4} />;
const GUTTER = 68;
/** How far the pointer has to travel before a press on an appointment becomes a drag. */
const SLOP = 5;

export function CalGrid({ c, props }: { c: ReturnType<typeof useCalendar>; props: Props }) {
  const { blocks, cur, day, go, hrsOf, mode, now, openAt, openBlock, openBooking, setError, setNotice, staffName, staffSel, team, today, view, weekDays, wkStaff, gHours, gStart, HOUR_PX, vm } = c;
  const week = view === 'week';
  const cols: Col[] = week ? weekDays.map((d) => ({ key: d.ymd, staffId: wkStaff, ymd: d.ymd })) : team.filter((m) => staffSel === 'all' || m.id === staffSel).map((m) => ({ key: m.id, staffId: m.id, ymd: day }));
  const colH = gHours.length * HOUR_PX, from0 = gStart * 60, to0 = from0 + gHours.length * 60;
  const y = (min: number) => (min - from0) / 60 * HOUR_PX;

  // A move that has been saved shows in its new place straight away, until the page has caught up.
  const [moved, setMoved] = useState<Moved | null>(null);
  useEffect(() => {
    if (!moved) return;
    const b = c.bookings.find((x) => x.id === moved.id);
    if (!b || !samePlace(placeOf(b), moved.from)) { setMoved(null); return; }
    const t = setTimeout(() => setMoved(null), 10000);
    return () => clearTimeout(t);
  }, [moved, c.bookings]);
  const bookings = moved ? c.bookings.map((b) => (b.id === moved.id && samePlace(placeOf(b), moved.from) ? { ...b, ...moved.to } : b)) : c.bookings;

  // Appointments that turn up while the same day is on screen get a short glow, so a new online booking is easy to spot.
  const shownKey = view + day, known = useRef<{ key: string; ids: Set<string> } | null>(null);
  const [glow, setGlow] = useState<ReadonlySet<string>>(new Set());
  useLayoutEffect(() => {
    const ids = new Set(c.bookings.map((b) => b.id)), was = known.current;
    known.current = { key: shownKey, ids };
    if (was?.key !== shownKey) return;
    const add = [...ids].filter((id) => !was.ids.has(id));
    if (add.length) setGlow((g) => new Set([...g, ...add]));
  }, [c.bookings, shownKey]);
  useEffect(() => { if (!glow.size) return; const t = setTimeout(() => setGlow(new Set()), 2700); return () => clearTimeout(t); }, [glow]);

  const win = (staffId: string, ymd: string) => workWindow(hrsOf(ymd), props.shifts ? props.shifts[staffId]?.[dayInfo(ymd).wd] : [0, 1440]);
  const world: MoveWorld = {
    today, now, window: win, staff: (id) => firstName(staffName(id), ''), serviceName: (id) => c.services.find((s) => s.id === id)?.name ?? 'that service',
    busy: [...bookings.map((b) => ({ ...placeOf(b), id: b.id, who: firstName(b.client, 'someone') })), ...blocks.map((b) => ({ id: b.id, staffId: b.staffId, dayYmd: b.dayYmd, start: b.start, end: b.end, who: kindName(b.kind).toLowerCase() }))],
    // Add-ons go with their main service, as when booking.
    offers: (id, staffId) => !!c.services.find((s) => s.id === id)?.addon || (props.offers[id] ?? []).includes(staffId),
  };
  const movable = (b: CalBk): Movable => ({ ...placeOf(b), id: b.id, client: firstName(b.client, 'This client'), serviceIds: b.serviceIds, hasSale: !!b.saleId && !b.refunded, live: b.status === 'checked_in' || b.status === 'in_progress' });
  const canDrag = (b: CalBk) => b.dayYmd >= today && vm(b).k !== 'done';

  /* ---------- pointer ---------- */
  const colEls = useRef<(HTMLDivElement | null)[]>([]);
  const scroller = useRef<HTMLDivElement>(null), names = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState<{ col: number; start: number } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [ask, setAsk] = useState<Drag | null>(null);
  const [card, setCard] = useState<{ id: string; box: DOMRect } | null>(null);
  const cardT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipClick = useRef(false);
  const latest = useRef({ cols, world });
  latest.current = { cols, world };
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => { stopDrag.current?.(); if (cardT.current) clearTimeout(cardT.current); }, []);

  const hideCard = () => { if (cardT.current) clearTimeout(cardT.current); cardT.current = null; setCard(null); };
  const showCard = (id: string, el: HTMLElement) => { hideCard(); cardT.current = setTimeout(() => { if (el.isConnected) setCard({ id, box: el.getBoundingClientRect() }); }, 250); };
  useEffect(() => {
    if (!card) return;
    const off = () => setCard(null);
    window.addEventListener('scroll', off, true);
    return () => window.removeEventListener('scroll', off, true);
  }, [card]);

  const minAt = (col: number, clientY: number) => { const r = colEls.current[col]?.getBoundingClientRect(); return r ? from0 + (clientY - r.top) / HOUR_PX * 60 : from0; };
  const freeAt = (col: number, clientY: number) => { const k = cols[col]; return slotAt(k.staffId, k.ymd, minAt(col, clientY), world); };

  const press = (e: RPointer<HTMLElement>, b: CalBk, colAt: number) => {
    if (e.button !== 0 || e.pointerType === 'touch' || !canDrag(b) || ask) return;
    const kind = (e.target as HTMLElement).closest('[data-size]') ? 'size' as const : 'move' as const;
    const x0 = e.clientX, y0 = e.clientY, min0 = minAt(colAt, y0), len = b.end - b.start, m = movable(b), home = placeOf(b);
    let on = false, px = x0, py = y0, raf = 0;
    let last: Drag | null = null;

    const follow = () => {
      let col = colAt;
      if (kind === 'move') {
        const rects = colEls.current.slice(0, latest.current.cols.length).map((el) => el?.getBoundingClientRect());
        const i = rects.findIndex((r) => r && px >= r.left && px < r.right);
        col = i >= 0 ? i : px < (rects[0]?.left ?? 0) ? 0 : rects.length - 1;
      }
      const k = latest.current.cols[col]; if (!k) return;
      // A small wobble leaves the time as it is, even one that is not on a quarter hour.
      const by = minAt(col, py) - min0, near = Math.abs(by) <= SNAP / 2;
      let to: Place;
      if (kind === 'size') { const end = Math.min(to0, Math.max(b.start + SNAP, near ? b.end : snapTo(b.end + by))); to = { ...home, end, gaps: end === b.end ? b.gaps : gapsOf(resizeLines(b.lines ?? [], end - b.start)) }; }
      else { const start = Math.max(from0, Math.min(to0 - len, near ? b.start : snapTo(b.start + by))); to = { ...home, staffId: k.staffId, dayYmd: k.ymd, start, end: start + len }; }
      if (last && samePlace(last.to, to)) return;
      last = { b, kind, to, why: samePlace(to, home) ? '' : moveProblem(m, to, latest.current.world) };
      setDrag(last);
    };
    // Near an edge the page (up and down) or the columns (sideways) scroll along.
    const tick = () => {
      const pace = (d: number) => Math.sign(d) * Math.min(18, Math.ceil(Math.abs(d) / 4));
      const top = (names.current?.getBoundingClientRect().bottom ?? 0) + 16, bottom = window.innerHeight - 40;
      const dy = py < top ? pace(py - top) : py > bottom ? pace(py - bottom) : 0;
      if (dy) window.scrollBy(0, dy);
      const s = scroller.current;
      if (s && kind === 'move' && s.scrollWidth > s.clientWidth) {
        const r = s.getBoundingClientRect(), dx = px < r.left + GUTTER ? pace(px - r.left - GUTTER) : px > r.right - 40 ? pace(px - r.right + 40) : 0;
        if (dx) s.scrollLeft += dx;
      }
      follow(); raf = requestAnimationFrame(tick);
    };
    const move = (ev: PointerEvent) => {
      px = ev.clientX; py = ev.clientY;
      if (on || Math.hypot(px - x0, py - y0) < SLOP) return;
      on = true; hideCard(); setSlot(null); setNotice(''); setError('');
      document.documentElement.dataset.drag = kind;
      raf = requestAnimationFrame(tick);
    };
    const end = () => {
      cancelAnimationFrame(raf); delete document.documentElement.dataset.drag; stopDrag.current = null;
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', end);
      window.removeEventListener('keydown', key, true); window.removeEventListener('blur', end);
      // The browser sends a click right after the button is let go, sometimes to whatever is underneath: that one is not a click.
      if (on) { skipClick.current = true; setTimeout(() => { skipClick.current = false; }, 0); }
      setDrag(null);
    };
    const up = () => {
      if (on) follow();
      const d = last; end();
      if (!on || !d || samePlace(d.to, home)) return;
      if (d.why) setNotice(d.why + ', so nothing was moved'); else setAsk(d);
    };
    const key = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && on) { ev.stopPropagation(); ev.preventDefault(); end(); } };
    stopDrag.current = end;
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', end);
    window.addEventListener('keydown', key, true); window.addEventListener('blur', end);
  };

  /* ---------- pieces ---------- */
  const shown = drag ?? ask;
  const booking = (b: CalBk, i: number) => {
    const v = vm(b), tone = v.tone, all = b.end - b.start, parts = busyParts(b.start, b.end, b.gaps), split = parts.length > 1;
    // With a wait in it, the text goes in the first part someone is needed for.
    const mins = split ? parts[0].e - parts[0].s : all, compact = mins <= 30, tiny = mins <= 15, grab = canDrag(b);
    const selected = c.open && mode === 'view' && cur?.id === b.id, accent = tone.fg.toUpperCase() === '#FFFFFF' ? '#5B3DF5' : tone.fg;
    const pad = week ? (compact ? '0 8px' : '6px 8px') : compact ? '0 10px' : '7px 10px', one = compact && !week, edge = week ? 3 : 5;
    const line = (size: number, extra = '') => S('max-width:100%;min-width:0;font-size:' + size + 'px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis' + extra);
    const open = () => { if (skipClick.current) return; hideCard(); openBooking(b.id); };
    const acts = {
      className: 'cal-bk' + (glow.has(b.id) ? ' cal-new' : ''), 'data-grab': grab ? '' : undefined, 'aria-label': v.label + (b.paid ? ', paid' : ''),
      onPointerDown: (e: RPointer<HTMLElement>) => press(e, b, i), onClick: open, onPointerLeave: hideCard,
      onPointerEnter: (e: RPointer<HTMLElement>) => { setSlot(null); if (e.pointerType !== 'touch' && !stopDrag.current && !ask && !c.open) showCard(b.id, e.currentTarget); },
    };
    const grip = grab && <span data-size="" aria-hidden="true" style={S('position:absolute;left:0;right:0;bottom:0;height:' + (tiny ? 5 : 9) + 'px;cursor:ns-resize')}><span className="cal-grip" /></span>;
    const body = (<>
      {b.paid && <span aria-hidden="true" style={S('position:absolute;top:' + (tiny ? 1 : 6) + 'px;right:6px;width:' + (tiny ? 12 : 16) + 'px;height:' + (tiny ? 12 : 16) + 'px;border-radius:999px;background:#14624A;display:flex;align-items:center;justify-content:center')}>{CHECK}</span>}
      <span style={line(tiny ? 11.5 : week ? 12.5 : 13, ';font-weight:600' + (one ? ';flex:0 1 auto' : ''))}>{b.client}</span>
      {(!week || !compact) && <span style={line(tiny ? 11 : week ? 11.5 : 12, one ? ';flex:0 100000 auto' : '')}>{b.services}</span>}
      {!week && mins >= 60 && <span style={S('font-size:12px;line-height:1.25;margin-top:2px')}>{v.time}</span>}
    </>);
    const r = tiny ? 7 : week ? 10 : 12, colour = 'box-sizing:border-box;overflow:hidden;border-radius:' + r + 'px;background:' + tone.bg + ';color:' + tone.fg + ';display:flex;';
    const text = colour + 'text-align:left;padding:' + pad + ';flex-direction:' + (one ? 'row' : 'column') + ';align-items:' + (one ? 'center' : 'flex-start') + ';justify-content:' + (compact && week ? 'center' : 'flex-start') + ';gap:' + (one ? 8 : 1) + 'px';
    const pos = 'position:absolute;left:' + edge + 'px;right:' + edge + 'px;top:' + (y(b.start) + 2) + 'px;height:' + (all / 60 * HOUR_PX - 4) + 'px' + (shown?.b.id === b.id ? ';opacity:.4' : '') + ';';
    if (!split) return <button key={b.id} {...acts} style={S(pos + text + ';border:0;font-family:inherit' + (selected ? ';box-shadow:inset 4px 0 0 ' + accent + ',0 8px 18px -8px ' + accent + ';z-index:2' : ''))}>{body}{grip}</button>;
    // While a colour develops the team member is free: that part is striped and lets the pointer through to the empty time under it, so
    // someone else can be booked there. A button cannot have a hole in it, so this one is put together from its parts.
    const others = world.busy.filter((x) => x.id !== b.id && x.staffId === b.staffId && x.dayYmd === b.dayYmd).flatMap((x) => busyParts(x.start, x.end, x.gaps));
    const at = (p: { s: number; e: number }) => 'position:absolute;left:0;right:0;top:' + (p.s - b.start) / 60 * HOUR_PX + 'px;height:' + ((p.e - p.s) / 60 * HOUR_PX - (p.e === b.end ? 4 : 2)) + 'px;';
    return (
      <div key={b.id} {...acts} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }} style={S(pos + 'pointer-events:none')}>
        {waitsOf(b.start, b.gaps).map((w) => (
          <span key={w.s} aria-hidden="true" style={S(at(w) + 'box-sizing:border-box;border-radius:6px;background:repeating-linear-gradient(135deg,' + tone.bg + ' 0,' + tone.bg + ' 5px,transparent 5px,transparent 11px);display:flex;align-items:center;justify-content:flex-end;padding:0 8px')}>
            {w.e - w.s >= 15 && !hit([w], others) && <span style={line(11.5, ';background:#FFFFFF;color:#4A525E;border-radius:999px;padding:0 8px')}>Processing</span>}
          </span>
        ))}
        {parts.map((p, n) => { const short = p.e - p.s <= 30; return (
          <span key={p.s} style={S(at(p) + 'pointer-events:auto;cursor:inherit;' + (n ? colour + 'padding:' + (short ? '0' : '6px') + ' 10px;align-items:' + (short ? 'center' : 'flex-start') : text) + (selected ? ';box-shadow:inset 4px 0 0 ' + accent : ''))}>
            {n ? <span style={line(p.e - p.s <= 15 ? 11 : 12)}>{b.client}</span> : body}{n === parts.length - 1 && grip}
          </span>
        ); })}
      </div>
    );
  };
  const block = (b: (typeof blocks)[number]) => {
    const k = kindName(b.kind), mins = b.end - b.start, sub = firstName(staffName(b.staffId), '') + ', ' + spanText(b.start, b.end), tiny = mins <= 15;
    return (
      <button key={b.id} onClick={() => { if (!skipClick.current) openBlock(b.id); }} onPointerEnter={() => setSlot(null)} aria-label={k + ', ' + sub}
        style={S('position:absolute;left:5px;right:5px;top:' + (y(b.start) + 2) + 'px;height:' + (mins / 60 * HOUR_PX - 4) + 'px;box-sizing:border-box;border:1px solid #DDE0E6;border-radius:' + (tiny ? 7 : 12) + 'px;background:' + HATCH + ';color:#4A525E;font:inherit;text-align:left;padding:' + (mins <= 30 ? '0 10px' : '6px 10px') + ';overflow:hidden;display:flex;flex-direction:column;justify-content:' + (mins <= 30 ? 'center' : 'flex-start') + ';gap:1px;outline:' + (mode === 'blockview' && c.blockId === b.id ? '1.5px solid rgba(14,17,22,0.35)' : 'none') + ';outline-offset:1px')}>
        <span style={S('font-size:' + (tiny ? 11.5 : week ? 12.5 : 13) + 'px;font-weight:600;line-height:1.25')}>{k}</span>{!week && mins >= 60 && <span style={S('font-size:12px')}>{sub}</span>}
      </button>
    );
  };
  /** Where the appointment would land, with its new time (or why it cannot go there) beside it. */
  const ghost = (d: Drag, i: number) => {
    const tone = vm(d.b).tone, bad = !!d.why, low = d.to.start - from0 < 30, right = cols.length > 1 && i >= cols.length / 2, mins = d.to.end - d.to.start;
    // See-through while it is processing, so whoever is booked there stays in view.
    const fill = bad ? '#FDE7E4' : tone.bg, px = (m: number) => m / 60 * HOUR_PX + 'px';
    const paint = d.to.gaps?.length ? 'linear-gradient(' + [...busyParts(0, mins, d.to.gaps).map((p) => ({ ...p, c: fill })), ...waitsOf(0, d.to.gaps).map((p) => ({ ...p, c: 'transparent' }))].sort((a, b) => a.s - b.s).map((p) => p.c + ' ' + px(p.s) + ' ' + px(p.e)).join(',') + ')' : fill;
    return (
      <div aria-hidden="true" style={S('position:absolute;left:3px;right:3px;top:' + y(d.to.start) + 'px;height:' + (mins / 60 * HOUR_PX) + 'px;box-sizing:border-box;border:2px solid ' + (bad ? '#B42318' : '#5B3DF5') + ';border-radius:' + (mins <= 15 ? 7 : 12) + 'px;background:' + paint + ';color:' + (bad ? '#B42318' : tone.fg) + ';padding:' + (mins <= 30 ? '0 8px' : '5px 8px') + ';z-index:4;pointer-events:none;box-shadow:0 12px 28px -10px rgba(14,17,22,.35);display:flex;flex-direction:column;justify-content:' + (mins <= 30 ? 'center' : 'flex-start'))}>
        <span style={S('font-size:' + (mins <= 15 ? 11 : 13) + 'px;font-weight:600;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>{d.b.client}</span>
        <span style={S('position:absolute;' + (low ? 'top:calc(100% + 6px)' : 'bottom:calc(100% + 6px)') + ';' + (right ? 'right:-2px' : 'left:-2px') + ';padding:4px 10px;border-radius:999px;background:' + (bad ? '#B42318' : '#0E1116') + ';color:#FFFFFF;font-size:12.5px;font-weight:500;line-height:1.4;white-space:nowrap')}>{d.why || (d.kind === 'size' ? duration(mins) + ', until ' + fmtMin(d.to.end) : spanText(d.to.start, d.to.end))}</span>
      </div>
    );
  };
  const shade = (a: number, b: number) => (b > a ? <div aria-hidden="true" className="cal-off" style={S('position:absolute;left:0;right:0;top:' + y(a) + 'px;height:' + (b - a) / 60 * HOUR_PX + 'px;pointer-events:none')} /> : null);

  const column = (k: Col, i: number) => {
    const w = win(k.staffId, k.ymd), closed = !hrsOf(k.ymd)?.open;
    return (
      <div key={k.key} ref={(el) => { colEls.current[i] = el; }} className="cal-col" style={S('flex:1 1 0;min-width:0;position:relative;height:' + colH + 'px;border-left:1px solid #EEF0F3;cursor:' + (slot?.col === i ? 'pointer' : 'default'))}
        onPointerMove={(e) => {
          if (e.pointerType === 'touch' || stopDrag.current || ask) return;
          const t = e.target === e.currentTarget ? freeAt(i, e.clientY) : null;
          setSlot((s) => (t === null ? null : s && s.col === i && s.start === t ? s : { col: i, start: t }));
        }}
        onPointerLeave={() => setSlot(null)}
        onClick={(e) => { if (skipClick.current || e.target !== e.currentTarget) return; const t = freeAt(i, e.clientY); if (t !== null) { setSlot(null); openAt(k.staffId, k.ymd, t); } }}>
        {w ? <>{shade(from0, Math.min(w[0], to0))}{shade(Math.max(w[1], from0), to0)}</> : shade(from0, to0)}
        {!w && <span style={S('position:absolute;left:0;right:0;top:12px;text-align:center;font-size:12.5px;color:#5E6673;pointer-events:none')}>{closed ? 'Closed' : 'Not working'}</span>}
        {slot?.col === i && <div aria-hidden="true" style={S('position:absolute;left:3px;right:3px;top:' + (y(slot.start) + 1) + 'px;height:' + (SNAP / 60 * HOUR_PX - 1) + 'px;box-sizing:border-box;z-index:1;border-radius:6px;background:#EEEAFE;color:#3A2BB5;padding:0 8px;font-size:12px;line-height:17px;font-weight:600;pointer-events:none')}>{fmtMin(slot.start)}</div>}
        {/* Anyone booked while someone else is processing is drawn over that visit, so visits with a wait come first. */}
        {bookings.filter((b) => b.staffId === k.staffId && b.dayYmd === k.ymd).sort((a, b) => (b.gaps?.length ? 1 : 0) - (a.gaps?.length ? 1 : 0)).map((b) => booking(b, i))}
        {blocks.filter((b) => b.staffId === k.staffId && b.dayYmd === k.ymd).map(block)}
        {shown && shown.to.staffId === k.staffId && shown.to.dayYmd === k.ymd && ghost(shown, i)}
      </div>
    );
  };

  const head = (k: Col): ReactNode => {
    if (!week) {
      const m = team.find((x) => x.id === k.staffId)!;
      return (
        <div key={k.key} style={S('flex:1 1 0;min-width:0;box-sizing:border-box;min-height:72px;display:flex;align-items:center;gap:10px;padding:14px 16px;border-left:1px solid #EEF0F3')}>
          <Avatar name={m.name} photo={m.photo} size="md" />
          <div style={S('min-width:0')}>
            <div style={S('font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>{m.name}</div>
            <div style={S('font-size:12.5px;color:#5E6673;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}>{m.role}</div>
          </div>
        </div>
      );
    }
    const d = dayInfo(k.ymd), closed = !hrsOf(k.ymd)?.open;
    return (
      <button key={k.key} onClick={() => go(k.ymd, 'day')} aria-label={d.full + (closed ? ', closed' : '') + '. Open this day'} style={S('flex:1 1 0;min-width:0;box-sizing:border-box;min-height:72px;justify-content:center;display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;border:0;border-left:1px solid #EEF0F3;background:transparent;font:inherit;color:#0E1116;cursor:pointer')}>
        <span style={S('font-size:12.5px;color:#5E6673')}>{d.abbr}</span>
        <span style={S('display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:999px;font-size:16px;font-weight:600;' + (k.ymd === today ? 'background:#0E1116;color:#FFFFFF' : 'color:#0E1116'))}>{d.num}</span>
      </button>
    );
  };

  // The names stay in view above the grid, so they sit outside its sideways scroll and follow it.
  const syncNames = () => { if (names.current && scroller.current) names.current.scrollLeft = scroller.current.scrollLeft; };
  useLayoutEffect(syncNames);
  const minW = 'min-width:' + (week ? 760 : Math.max(760, GUTTER + cols.length * 170)) + 'px';
  const showNow = cols.some((k) => k.ymd === today) && now >= from0 && now <= to0;
  const hover = card && !c.open && !drag && !ask ? bookings.find((b) => b.id === card.id) : null;

  return (<>
    <div ref={names} style={S('position:sticky;top:0;z-index:5;overflow:hidden;background:#FFFFFF;border-bottom:1px solid #E6E8EC')}>
      <div style={S('display:flex;' + minW)}><div style={S('flex:0 0 ' + GUTTER + 'px')} />{cols.map(head)}</div>
    </div>
    <div ref={scroller} onScroll={syncNames} style={S('overflow-x:auto;overflow-y:hidden')}>
      <div style={S('position:relative;display:flex;' + minW)}>
        <div style={S('flex:0 0 ' + GUTTER + 'px')}>
          {gHours.map((h) => <div key={h} style={S('height:' + HOUR_PX + 'px;box-sizing:border-box;padding:6px 0 0;text-align:center;font-size:12px;color:#5E6673')}>{fmtMin(h * 60)}</div>)}
        </div>
        {cols.map(column)}
        {showNow && (
          <div style={S('position:absolute;left:' + GUTTER + 'px;right:0;top:' + y(now) + 'px;height:0;border-top:2px solid #5B3DF5;pointer-events:none;z-index:2')}>
            <span style={S('position:absolute;left:-5px;top:-6px;width:10px;height:10px;border-radius:999px;background:#5B3DF5')} />
            <span style={S('position:absolute;left:-62px;top:-11px;padding:2px 7px;border-radius:999px;background:#5B3DF5;color:#FFFFFF;font-size:11.5px;font-weight:500')}>{fmtMin(now)}</span>
          </div>
        )}
      </div>
    </div>
    {hover && <HoverCard b={hover} v={vm(hover)} staff={staffName(hover.staffId)} box={card!.box} />}
    {ask && <MoveAsk d={ask} staffName={staffName} onClose={() => setAsk(null)}
      onDone={(note) => { setMoved({ id: ask.b.id, from: placeOf(ask.b), to: ask.to }); setAsk(null); setNotice(note); c.refresh(); }} />}
  </>);
}
