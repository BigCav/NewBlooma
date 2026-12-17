'use client';
// Download buttons on a computer: the client list, sales for any run of days, and the report on screen, each as an Excel file made in the browser.
import { useEffect, useRef, useState } from 'react';
import { S } from '@/app/(dash)/calendar/pickers';
import { exportMarketing, exportSales, exportServices } from '@/app/(dash)/export-actions';
import { plural } from '@/lib/display';
import { clientsBook, dayText, reportBook, saleSpans, salesBook, spanText, type ClientOut, type ReportIn, type SaleOut, type ServiceOut } from '@/lib/sheets';
import { makeXlsx, type Sheet } from '@/lib/xlsx';
import { postToast } from './toast';
import { BLACK, FIELD_IN, Field, FieldError, FilterChip, OUTLINE, OUTLINE_SM, dim } from './ui';

const OFFLINE = 'That did not download. Check your connection and try again.';
/** A reason the server gave, to show as it is. */
class Told extends Error {}

/** Every page of something, one after another. `stop` ends it early (the box was closed). */
async function every<T>(get: (page: number) => Promise<{ rows: T[]; more: boolean } | { error: string }>, stop?: () => boolean): Promise<T[]> {
  const all: T[] = [];
  for (let page = 0; !stop?.(); page++) {
    const r = await get(page);
    if ('error' in r) throw new Told(r.error);
    for (const x of r.rows) all.push(x);
    if (!r.more) break;
  }
  return all;
}

async function save(sheets: Sheet[], name: string) {
  const url = URL.createObjectURL(new Blob([await makeXlsx(sheets)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url; a.download = name + '.xlsx';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

const ARROW = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></svg>;
function Btn({ busy, off, label, onClick, popup }: { busy?: boolean; off?: boolean; label: string; onClick: () => void; popup?: boolean }) {
  const stop = !!busy || !!off;
  return <button type="button" className="ghost" onClick={onClick} disabled={stop} aria-busy={busy} aria-label={label} title={label} aria-haspopup={popup ? 'dialog' : undefined} style={S(OUTLINE_SM + ';display:flex;align-items:center;gap:8px' + dim(stop))}>{ARROW}{busy ? 'Preparing' : 'Download'}</button>;
}

/** Runs a download and says how it went. */
function useDownload() {
  const [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<string>) => {
    setBusy(true);
    try { postToast(await f(), 4000); } catch (e) { postToast(e instanceof Told ? e.message : OFFLINE, 6000); }
    setBusy(false);
  };
  return { busy, run };
}

/** The clients in the list (filtered and searched as it is), in the order they are in. */
export function ClientsDownload({ rows, all, today }: { rows: ClientOut[]; /** Nothing is filtered out. */ all: boolean; today: string }) {
  const { busy, run } = useDownload();
  return <Btn busy={busy} off={!rows.length} label={all ? 'Download all clients as a spreadsheet' : `Download ${plural(rows.length, 'client')} as a spreadsheet`} onClick={() => run(async () => {
    await save(clientsBook(rows, new Set(await every(exportMarketing))), `Clients ${dayText(today)}`);
    return plural(rows.length, 'client') + ' downloaded';
  })} />;
}

/** The report for the days chosen on screen, with every service and every day in it. */
export function ReportDownload({ p, heat }: { p: ReportIn; heat: { label: string; values: number[] }[] }) {
  const { busy, run } = useDownload();
  return <Btn busy={busy} label={`Download this report as a spreadsheet, ${p.label}`} onClick={() => run(async () => {
    const sum = new Map<string, ServiceOut>();
    for (const s of await every((n) => exportServices(p.from, p.to, n))) { const x = sum.get(s.id); if (x) { x.n += s.n; x.cents += s.cents; } else sum.set(s.id, { ...s }); }
    await save(reportBook(p, [...sum.values()], heat), `Report ${spanText(p.from, p.to)}`);
    return 'Report downloaded';
  })} />;
}

/** Sales: the list on screen is only the last two weeks, so this asks which days. */
export function SalesDownload(p: { today: string; yearFrom: number }) {
  const [open, setOpen] = useState(false);
  return (<><Btn label="Download sales as a spreadsheet" popup onClick={() => setOpen(true)} />{open && <SalesBox {...p} onClose={() => setOpen(false)} />}</>);
}

function SalesBox({ today, yearFrom, onClose }: { today: string; yearFrom: number; onClose: () => void }) {
  const spans = saleSpans(today, yearFrom);
  const [d, setD] = useState({ from: spans[0].from, to: spans[0].to });
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const box = useRef<HTMLDivElement>(null), shut = useRef(false);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    shut.current = false;
    box.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    return () => { shut.current = true; if (was?.isConnected) was.focus({ preventScroll: true }); };
  }, []);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); return; }
    if (e.key !== 'Tab') return;
    const f = [...(box.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)') ?? [])], first = f[0], last = f.at(-1);
    // Only at the two ends: in between, Tab also steps through the day, month and year of a date.
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  };
  const go = async () => {
    if (!d.from || !d.to) { setErr('Choose both dates.'); return; }
    if (d.to < d.from) { setErr('Choose a start date that is before the end date.'); return; }
    setBusy(true); setErr('');
    const off = () => shut.current;
    try {
      const list: SaleOut[] = await every((n) => exportSales(d.from, d.to, false, n), off);
      list.push(...await every((n) => exportSales(d.from, d.to, true, n), off));
      if (off()) return;
      if (!list.length) { setErr('There are no paid sales or refunds in those days.'); setBusy(false); return; }
      await save(salesBook(list, d.from, d.to), `Sales ${spanText(d.from, d.to)}`);
      const back = list.filter((s) => s.refund).length;
      postToast(plural(list.length - back, 'sale') + (back ? ' and ' + plural(back, 'refund') : '') + ' downloaded', 4000);
      onClose();
    } catch (e) { if (!off()) { setErr(e instanceof Told ? e.message : OFFLINE); setBusy(false); } }
  };
  const set = (v: typeof d) => { setErr(''); setD(v); };
  const date = (k: 'from' | 'to', label: string) => <div style={S('flex:1 1 0;min-width:0')}><Field label={label}><input type="date" value={d[k]} max={today} disabled={busy} onChange={(e) => set({ ...d, [k]: e.target.value })} style={FIELD_IN} /></Field></div>;
  return (
    <div data-layer="fade" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} style={S('position:fixed;inset:0;z-index:1000;background:rgba(14,17,22,0.35);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;color:#0E1116')}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="dl-q" onKeyDown={key} style={S('width:100%;max-width:460px;max-height:100%;overflow-y:auto;box-sizing:border-box;background:#FFFFFF;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:18px')}>
        <div>
          <h2 id="dl-q" style={S('margin:0;font-size:22px;font-weight:600;letter-spacing:-0.02em')}>Download sales</h2>
          <p style={S('margin:6px 0 0;color:#5E6673;font-size:14px;line-height:1.5')}>Paid sales and refunds, with the same totals as your Daily summary. Unpaid sales and gift cards sold are left out.</p>
        </div>
        <div role="group" aria-label="Quick choices" style={S('display:flex;flex-wrap:wrap;gap:8px')}>{spans.map((x) => <FilterChip key={x.id} on={x.from === d.from && x.to === d.to} onClick={() => { if (!busy) set({ from: x.from, to: x.to }); }}>{x.label}</FilterChip>)}</div>
        <div style={S('display:flex;gap:10px')}>{date('from', 'From')}{date('to', 'To')}</div>
        {!!err && <FieldError>{err}</FieldError>}
        <div style={S('display:flex;gap:10px')}>
          <button type="button" className="ghost" onClick={onClose} style={S(OUTLINE)}>Cancel</button>
          <button type="button" onClick={go} disabled={busy} aria-busy={busy} style={S(BLACK + dim(busy))}>{busy ? 'Preparing' : 'Download'}</button>
        </div>
      </div>
    </div>
  );
}
