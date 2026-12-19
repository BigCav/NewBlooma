'use client';
// A salon's service menu, used on its public page and in the booking steps, so a long menu (90 services) stays easy to get through:
// a search box, a row of category chips that stays at the top while you scroll and jumps to a category, and each category showing its
// first few services with "Show all" for the rest. Searching shows every match.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, filterChipCss } from '@/components/ui';
import { S } from '../../(dash)/calendar/pickers';

type Item = { id: string; name: string; desc: string; cat: string };

/** How many services a category shows before "Show all". A category with just one more than this shows them all. */
const FIRST = 5;

/** The element that scrolls the list: the nearest scrolling parent, or the page. */
function scrollerOf(el: HTMLElement | null): HTMLElement | Window {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return window;
}

export function MenuList<T extends Item>({ items, cats, m, render, after, open = [], gutter = 20, top = 0 }: {
  items: T[]; cats: string[]; m: boolean;
  /** One service's card. */
  render: (s: T) => ReactNode;
  /** Anything to show under a category, such as extras for a picked service. */
  after?: (cat: string) => ReactNode;
  /** Services whose category starts fully open (picked ones). */
  open?: string[];
  /** The page's side padding, so the sticky chip row can reach the edges. */
  gutter?: number;
  /** The scrolling box's top padding: the row sticks that far up, so it sits flush with the top edge. */
  top?: number;
}) {
  const [q, setQ] = useState('');
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [active, setActive] = useState(cats[0] ?? '');
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  /** While a chip's jump is scrolling, the scroll does not move the highlight. */
  const hold = useRef(0);
  const query = q.trim().toLowerCase();
  const match = (s: T) => !query || (s.name + ' ' + s.desc + ' ' + s.cat).toLowerCase().includes(query);
  const groups = (cats.length ? cats : ['']).map((c) => ({ c, list: items.filter((s) => (!cats.length || s.cat === c) && match(s)) })).filter((g) => g.list.length);
  const many = items.length > 8;
  const chips = cats.length > 1 && !query;
  const headId = (c: string) => 'cat-' + c;

  // The chip for the category being read lights up as you scroll.
  useEffect(() => {
    if (!chips) return;
    const sc = scrollerOf(root.current);
    const onScroll = () => {
      if (Date.now() < hold.current) return;
      const edge = (bar.current?.getBoundingClientRect().bottom ?? 0) + 48;
      let cur = cats[0] ?? '';
      for (const c of cats) { const h = document.getElementById(headId(c)); if (h && h.offsetParent !== null && h.getBoundingClientRect().top <= edge) cur = c; }
      setActive(cur);
    };
    sc.addEventListener('scroll', onScroll, { passive: true });
    return () => sc.removeEventListener('scroll', onScroll);
  }, [chips, cats.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

  const jump = (c: string) => {
    setActive(c);
    hold.current = Date.now() + 900;
    const h = root.current?.querySelector<HTMLElement>('#' + CSS.escape(headId(c)));
    h?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div ref={root} style={S('display:flex;flex-direction:column;gap:' + (m ? 18 : 22) + 'px;flex:0 0 auto')}>
      {(many || chips) && (
        <div ref={bar} style={S('position:sticky;top:-' + top + 'px;z-index:3;display:flex;flex-direction:column;gap:10px;background:#F4F5F7;margin:0 -' + gutter + 'px;padding:8px ' + gutter + 'px 10px')}>
          {many && (
            <label style={S('display:flex;align-items:center;gap:10px;height:' + (m ? 46 : 48) + 'px;box-sizing:border-box;padding:0 16px;border:1px solid #E6E8EC;border-radius:999px;background:#FFFFFF')}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8A93A0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: '0 0 auto' }}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>
              <input type="text" inputMode="search" enterKeyHint="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services" aria-label="Search services" style={S('flex:1 1 auto;min-width:0;height:100%;border:0;outline:none;background:transparent;font:inherit;font-size:16px;color:#0E1116;padding:0')} />
              {!!q && <button type="button" onClick={() => setQ('')} aria-label="Clear search" style={S('flex:0 0 32px;width:32px;height:32px;margin-right:-8px;border:0;border-radius:999px;background:#F4F5F7;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0')}><Icon name="close" size={14} color="#5E6673" /></button>}
            </label>
          )}
          {chips && (
            <div role="group" className="hscroll" aria-label="Jump to a category" style={S('display:flex;gap:8px;overflow-x:auto;margin:0 -' + gutter + 'px;padding:0 ' + gutter + 'px')}>
              {cats.map((c) => <button key={c} type="button" onClick={() => jump(c)} aria-pressed={active === c} style={S(filterChipCss(active === c, m) + ';height:38px')}>{c}</button>)}
            </div>
          )}
        </div>
      )}
      {groups.length === 0 && <span style={S('color:#5E6673;font-size:14px')}>{query ? `No services match "${q.trim()}".` : 'No services are open for online booking yet.'}</span>}
      {groups.map((g) => {
        const all = g.list.length;
        const full = !!query || shown[g.c] || all <= FIRST + 1 || g.list.slice(FIRST).some((s) => open.includes(s.id));
        const list = full ? g.list : g.list.slice(0, FIRST);
        return (
          <div key={g.c || 'all'} style={S('display:flex;flex-direction:column;gap:10px')}>
            {!!g.c && <h2 id={headId(g.c)} style={S('margin:0 0 2px;font-size:' + (m ? 16 : 18) + 'px;font-weight:600;letter-spacing:-0.01em;scroll-margin-top:' + (many ? 128 : 72) + 'px')}>{g.c}{query ? '' : <span style={S('margin-left:8px;font-size:13.5px;font-weight:400;color:#8A93A0')}>{all}</span>}</h2>}
            <ul style={S('margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px')}>{list.map((s, i) => {
              // Services that "Show all" just revealed ease in one after another.
              const fresh = !query && shown[g.c] && i >= FIRST;
              return <li key={s.id} className={fresh ? 'card-in' : undefined} style={{ ...S('flex:0 0 auto'), ...(fresh ? { animationDelay: Math.min(i - FIRST, 8) * 30 + 'ms' } : null) }}>{render(s)}</li>;
            })}</ul>
            {!full && <button type="button" className="ghost" onClick={() => setShown({ ...shown, [g.c]: true })} style={S('align-self:flex-start;height:40px;padding:0 16px;border:1px solid #E1E4E9;border-radius:999px;background:#FFFFFF;font:inherit;font-size:14px;font-weight:500;color:#0E1116;cursor:pointer')}>Show all {all}</button>}
            {after?.(g.c)}
          </div>
        );
      })}
    </div>
  );
}
