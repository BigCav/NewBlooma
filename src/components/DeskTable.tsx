'use client';
// The list on a computer's Clients, Sales, Services, Products and Team pages: headings that sort, and one row per thing that opens it.
// Every column fits however narrow the window is (the styles are under "Lists on a computer" in globals.css); nothing is off to the side.
import { useState, type ReactNode } from 'react';
import { S } from '@/app/(dash)/calendar/pickers';
import { nextSort, sortRows, sortWords, type Sort, type SortKind, type SortValue } from '@/lib/sort';

export type Col<T> = {
  id: string; label: string;
  /** Its share of the width, and the least it can be read at. */
  flex: number; min?: number;
  sort: SortKind; value: (r: T) => SortValue;
  cell: (r: T) => ReactNode;
  /** Extra style for the cells (weight, colour), and where the column sits. */
  css?: string; align?: 'center' | 'right';
  /** Cut a long text off with dots instead of wrapping it. */
  clip?: boolean;
  /** Today's column on Team. */
  strong?: boolean;
};

const box = (c: { flex: number; min?: number; align?: string }) => `flex:${c.flex} 1 0;min-width:${c.min ?? 0}px` + (c.align ? ';text-align:' + c.align : '');
const CLIP = ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis';

/** The sorted rows as well as the table, for a page that needs both (a download in the order on screen). */
export function useSorted<T>(rows: T[], cols: Col<T>[]) {
  const [sort, setSort] = useState<Sort | null>(null);
  const by = sort && cols.find((c) => c.id === sort.id);
  return { sort, setSort, rows: by ? sortRows(rows, by.value, sort.down) : rows };
}

export function DeskTable<T extends { id: string }>({ cols, sorted, max, onPick, onOpen, hint, isOn, label }: {
  cols: Col<T>[]; sorted: { sort: Sort | null; setSort: (s: Sort | null) => void; rows: T[] }; max?: number;
  onPick: (id: string) => void; /** Double click. */ onOpen?: (id: string) => void; hint?: string;
  isOn: (r: T) => boolean; /** What a screen reader says for a row. */ label: (r: T) => string;
}) {
  const { sort, setSort } = sorted, rows = max ? sorted.rows.slice(0, max) : sorted.rows;
  const on = sort && cols.find((c) => c.id === sort.id);
  return (
    <div className="dt"><div className="dt-in">
      <div className="dt-head" role="group" aria-label="Sort the list">
        {cols.map((c) => {
          const mine = sort?.id === c.id, next = nextSort(sort, c.id, c.sort);
          const down = mine ? sort.down : !!next?.down;
          return (
            <button key={c.id} type="button" onClick={() => setSort(next)} aria-pressed={mine} aria-label={'Sort by ' + c.label + (mine ? ', now ' + sortWords(c.sort, sort.down) : '')}
              title={next ? 'Sort ' + sortWords(c.sort, next.down) : 'Back to the usual order'} style={S(box(c) + (mine || c.strong ? ';color:#0E1116;font-weight:600' : ''))}>
              <span>{c.label}<svg className={mine ? 'on' : undefined} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={down ? 'M12 5v14M6 13l6 6 6-6' : 'M12 19V5M6 11l6-6 6 6'} /></svg></span>
            </button>
          );
        })}
      </div>
      <span role="status" className="dt-say">{on && sort ? `Sorted by ${on.label}, ${sortWords(on.sort, sort.down)}` : ''}</span>
      {rows.map((r) => (
        <button key={r.id} type="button" className="s-row dt-row" onClick={() => onPick(r.id)} onDoubleClick={onOpen && (() => onOpen(r.id))} title={hint} aria-label={label(r)} style={isOn(r) ? { background: '#F4F5F7' } : undefined}>
          {cols.map((c) => <span key={c.id} className={c.align === 'center' ? 'dt-mid' : undefined} style={S(box(c) + (c.clip ? CLIP : '') + (c.css ? ';' + c.css : ''))}>{c.cell(r)}</span>)}
        </button>
      ))}
    </div></div>
  );
}

/** The first cell: a picture or tile, the name, and a grey line under it. */
export function Lead({ pic, name, sub, after }: { pic: ReactNode; name: string; sub?: string; after?: ReactNode }) {
  return (
    <span style={S('display:flex;align-items:center;gap:12px;min-width:0')}>
      <span className="dt-pic">{pic}</span>
      <span style={S('min-width:0')}>
        <span style={S('display:block;font-size:14px;font-weight:600' + CLIP)}>{name}{after}</span>
        {sub !== undefined && <span style={S('display:block;font-size:12.5px;color:#5E6673' + CLIP)}>{sub}</span>}
      </span>
    </span>
  );
}
