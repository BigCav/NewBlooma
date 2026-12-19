'use client';
// A salon's service menu, used on its public page, in the booking steps and on a team member's profile, so a long menu (90 services)
// stays easy to get through: a row of category chips that stays at the top while you scroll and jumps to a category, and each category
// showing its first few services with "Show all" for the rest. The same component everywhere, so the chips, cards and spacing match.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { filterChipCss } from '@/components/ui';
import { S } from '../../(dash)/calendar/pickers';
import { keep, kept, returning } from './returning';

type Item = { id: string; name: string; desc: string; cat: string };

/** "Show all" and "Show fewer": as wide as the cards above, so they line up with them. */
const MORE = 'width:100%;height:44px;padding:0 16px;box-sizing:border-box;border:1px solid #E1E4E9;border-radius:999px;background:#FFFFFF;font:inherit;font-size:14px;font-weight:500;color:#0E1116;cursor:pointer';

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

export function MenuList<T extends Item>({ items, cats, m, render, after, open = [], gutter = 20, top = 0, memo, around = 16 }: {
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
  /** Salon slug and a name for this list, so the categories opened with "Show all" are still open on the way back from booking. */
  memo?: { slug: string; key: string };
  /** The space above the category row on this page; the same space is left below it, so the row sits evenly between what comes before and after. */
  around?: number;
}) {
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const memoKey = memo ? 'bk-shown:' + memo.key : '';
  /** Put back as it was on the way back from booking: no easing in. */
  const still = useRef(false);
  useLayoutEffect(() => {
    if (!memo || !returning(memo.slug)) return;
    try { const v = JSON.parse(kept(memoKey) ?? '{}'); if (v && typeof v === 'object') { still.current = true; setShown(v); } } catch { /* nothing kept */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const setOpen = (c: string, on: boolean) => { still.current = false; const next = { ...shown, [c]: on }; setShown(next); if (memoKey) keep(memoKey, JSON.stringify(next)); };
  const [active, setActive] = useState(cats[0] ?? '');
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  /** While a chip's jump is scrolling, the scroll does not move the highlight. */
  const hold = useRef(0);
  const groups = (cats.length ? cats : ['']).map((c) => ({ c, list: items.filter((s) => !cats.length || s.cat === c) })).filter((g) => g.list.length);
  const chips = cats.length > 1;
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
      {chips && (
        <div ref={bar} style={S('position:sticky;top:-' + top + 'px;z-index:3;display:flex;flex-direction:column;gap:10px;background:#F4F5F7;margin:-12px -' + gutter + 'px ' + (around - 12 - (m ? 18 : 22)) + 'px;padding:12px ' + gutter + 'px')}>
            <div role="group" className={m ? 'hscroll' : undefined} aria-label="Jump to a category" style={S(m ? 'display:flex;gap:8px;overflow-x:auto;margin:0 -' + gutter + 'px;padding:0 ' + gutter + 'px' : 'display:flex;flex-wrap:wrap;gap:8px')}>
              {cats.map((c) => <button key={c} type="button" onClick={() => jump(c)} aria-pressed={active === c} style={S(filterChipCss(active === c, m) + ';height:38px')}>{c}</button>)}
            </div>
        </div>
      )}
      {groups.length === 0 && <span style={S('color:#5E6673;font-size:14px')}>No services are open for online booking yet.</span>}
      {groups.map((g) => {
        const all = g.list.length;
        const full = shown[g.c] || all <= FIRST + 1 || g.list.slice(FIRST).some((s) => open.includes(s.id));
        const list = full ? g.list : g.list.slice(0, FIRST);
        return (
          <div key={g.c || 'all'} style={S('display:flex;flex-direction:column;gap:10px')}>
            {!!g.c && <h2 id={headId(g.c)} style={S('margin:0 0 2px;font-size:' + (m ? 16 : 18) + 'px;font-weight:600;letter-spacing:-0.01em;scroll-margin-top:72px')}>{g.c}{<span style={S('margin-left:8px;font-size:13.5px;font-weight:400;color:#8A93A0')}>{all}</span>}</h2>}
            <ul style={S('margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px')}>{list.map((s, i) => {
              // Services that "Show all" just revealed ease in one after another.
              const fresh = shown[g.c] && i >= FIRST && !still.current;
              return <li key={s.id} className={fresh ? 'card-in' : undefined} style={{ ...S('flex:0 0 auto'), ...(fresh ? { animationDelay: Math.min(i - FIRST, 8) * 30 + 'ms' } : null) }}>{render(s)}</li>;
            })}</ul>
            {!full && <button type="button" className="ghost" onClick={() => setOpen(g.c, true)} aria-expanded={false} style={S(MORE)}>Show all {all}</button>}
            {full && shown[g.c] && all > FIRST + 1 && <button type="button" className="ghost" aria-expanded onClick={() => {
              setOpen(g.c, false);
              // Back to the category's heading if folding it away would leave the person further down the page than its first services.
              const h = document.getElementById(headId(g.c)); const b = bar.current?.getBoundingClientRect().bottom ?? 0;
              if (h && h.getBoundingClientRect().top < b) requestAnimationFrame(() => h.scrollIntoView({ behavior: 'smooth', block: 'start' }));
            }} style={S(MORE)}>Show fewer</button>}
            {after?.(g.c)}
          </div>
        );
      })}
    </div>
  );
}
