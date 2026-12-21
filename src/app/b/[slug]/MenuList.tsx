'use client';
// A salon's service menu, used on its public page, in the booking steps and on a team member's profile, so a long menu (90 services)
// stays easy to get through: a row of category chips that stays at the top while you scroll and jumps to a category, and each category
// showing its first few services with "Show all" for the rest. The same component everywhere, so the chips, cards and spacing match.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { filterChipCss } from '@/components/ui';
import { S } from '../../(dash)/calendar/pickers';
import { keep, kept, returning } from './returning';

type Item = { id: string; name: string; desc: string; cat: string };

/** "Show all": as wide as the cards above, so it lines up with them. Once opened, a category stays open (no "Show fewer"). */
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

export function MenuList<T extends Item>({ items, cats, m, render, after, open = [], gutter = 20, top = 0, memo, around = 16, start, ghost = false, grid }: {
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
  /** Where the list opens: this category's chip lit and its heading just under the chips, with this service (if any) in view.
   *  Set before the first paint, so the list never shows somewhere else first and then jumps. */
  start?: { cat: string; id?: string };
  /** Loading: headings and "Show all" shimmer in their exact places and sizes (their words kept but hidden), until the real list arrives. */
  ghost?: boolean;
  /** Cards side by side in columns at least this wide (the salon admin's Services on a computer). */
  grid?: number;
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
  const [active, setActive] = useState(start?.cat && cats.includes(start.cat) ? start.cat : cats[0] ?? '');
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  /** While a chip's jump is scrolling, the scroll does not move the highlight. */
  const hold = useRef(0);
  const groups = (cats.length ? cats : ['']).map((c) => ({ c, list: items.filter((s) => !cats.length || s.cat === c) })).filter((g) => g.list.length);
  const chips = cats.length > 1;
  const headId = (c: string) => 'cat-' + c;

  // The chip for the category being read lights up as you scroll. Headings are looked up inside this list only, since another list with the
  // same categories can be on the page too. Listening from before the first paint, so a page that puts its scroll back (the way back from
  // booking) lights the right chip before anything shows, instead of sliding the highlight across.
  // Opened on a picked service (the booking steps), its category stays lit until the person scrolls themselves: a service near the end
  // can't bring its heading up to the chips, and the scroll that shows it must not light the category above.
  const pinned = useRef(!!start?.cat);
  useLayoutEffect(() => {
    if (!chips) return;
    const sc = scrollerOf(root.current);
    const onScroll = () => {
      if (pinned.current || Date.now() < hold.current) return;
      const edge = (bar.current?.getBoundingClientRect().bottom ?? 0) + 48;
      let cur = cats[0] ?? '';
      for (const c of cats) { const h = root.current?.querySelector<HTMLElement>('#' + CSS.escape(headId(c))); if (h && h.offsetParent !== null && h.getBoundingClientRect().top <= edge) cur = c; }
      // Scrolled right to the end: the last category whose heading is in view, since its heading may never reach the chips.
      const end = sc instanceof HTMLElement ? sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2 : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (end) {
        const bottom = sc instanceof HTMLElement ? sc.getBoundingClientRect().bottom : window.innerHeight;
        for (const c of cats) { const h = root.current?.querySelector<HTMLElement>('#' + CSS.escape(headId(c))); if (h && h.offsetParent !== null && h.getBoundingClientRect().top < bottom - 40) cur = c; }
      }
      setActive(cur);
    };
    // The person's own scroll (finger, wheel, keys) lets the highlight follow again.
    const free = () => { pinned.current = false; };
    sc.addEventListener('scroll', onScroll, { passive: true });
    for (const ev of ['touchstart', 'wheel', 'keydown', 'mousedown'] as const) window.addEventListener(ev, free, { passive: true, capture: true });
    return () => { sc.removeEventListener('scroll', onScroll); for (const ev of ['touchstart', 'wheel', 'keydown', 'mousedown'] as const) window.removeEventListener(ev, free, { capture: true }); };
  }, [chips, cats.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

  const chipRow = useRef<HTMLDivElement>(null);
  /** On a phone the chips scroll sideways: bring the lit one fully into view, with room for its neighbour to peek out, so the highlight
   *  never sits off the edge. It slides there, unless `smooth` is false (the first frames, and the way back from booking, put it straight in place). */
  const showChip = (smooth: boolean) => {
    const row = chipRow.current, chip = row?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (!m || !row || !chip || row.scrollWidth <= row.clientWidth) return;
    const a = row.getBoundingClientRect(), b = chip.getBoundingClientRect(), room = gutter + 28;
    if (b.left >= a.left + room && b.right <= a.right - room) return;
    // Centred, so the chips either side show too; the browser keeps it within the row's ends.
    const to = row.scrollLeft + (b.left + b.width / 2) - (a.left + a.width / 2);
    row.scrollTo({ left: to, behavior: smooth ? 'smooth' : ('instant' as ScrollBehavior) });
  };
  const born = useRef(0);
  useEffect(() => { born.current = performance.now(); }, []);
  // Follows the lit chip as it changes, from scrolling the list or tapping a chip, either way along the row.
  useEffect(() => { showChip(performance.now() - born.current > 400); }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const r = root.current;
    if (!start?.cat || !chips || !r || r.getClientRects().length === 0) return;
    // The lit chip in view, without sliding the row.
    showChip(false);
    if (start.cat === cats[0] && !start.id) return;
    const h = r.querySelector<HTMLElement>('#' + CSS.escape(headId(start.cat)));
    if (!h) return;
    const found = scrollerOf(r);
    const sc = found instanceof HTMLElement ? found : null;
    const win = !sc;
    const by = (d: number) => { if (!d) return; if (win) window.scrollTo({ top: window.scrollY + d, behavior: 'instant' as ScrollBehavior }); else if (sc) sc.scrollTop += d; };
    const viewTop = sc ? sc.getBoundingClientRect().top : 0;
    // The heading where tapping its chip puts it (its scroll-margin-top).
    if (start.cat !== cats[0]) by(h.getBoundingClientRect().top - (viewTop + 72));
    const card = start.id ? r.querySelector<HTMLElement>('#' + CSS.escape('svc-' + start.id)) : null;
    if (!card) return;
    // A service further down its category: scroll on just enough to show it whole, keeping it below the chips.
    const viewBottom = (sc ? sc.getBoundingClientRect().bottom : window.innerHeight) - 16;
    const c = card.getBoundingClientRect(), barBottom = bar.current?.getBoundingClientRect().bottom ?? viewTop;
    if (c.bottom > viewBottom) by(Math.min(c.bottom - viewBottom, c.top - (barBottom + 8)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const jump = (c: string) => {
    setActive(c);
    hold.current = Date.now() + 900;
    const h = root.current?.querySelector<HTMLElement>('#' + CSS.escape(headId(c)));
    h?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div ref={root} style={S('display:flex;flex-direction:column;gap:' + (m ? 18 : 22) + 'px;flex:0 0 auto')}>
      {chips && (
        <div ref={bar} className="fe-t" style={S('position:sticky;top:-' + top + 'px;z-index:3;display:flex;flex-direction:column;gap:10px;background:#F4F5F7;margin:-12px -' + gutter + 'px ' + (around - 12 - (m ? 18 : 22)) + 'px;padding:12px ' + gutter + 'px')}>
            <div ref={chipRow} role="group" className={m ? 'hscroll' : undefined} aria-label="Jump to a category" style={S(m ? 'display:flex;gap:8px;overflow-x:auto;margin:0 -' + gutter + 'px;padding:0 ' + gutter + 'px' : 'display:flex;flex-wrap:wrap;gap:8px')}>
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
            {!!g.c && <h2 id={headId(g.c)} style={S('margin:0 0 2px;font-size:' + (m ? 16 : 18) + 'px;font-weight:600;letter-spacing:-0.01em;scroll-margin-top:72px')}>{ghost ? <span className="sk" style={S('border-radius:8px')}><span style={S('visibility:hidden')}>{g.c}<span style={S('margin-left:8px;font-size:13.5px;font-weight:400')}>{all}</span></span></span> : <>{g.c}{<span style={S('margin-left:8px;font-size:13.5px;font-weight:400;color:#8A93A0')}>{all}</span>}</>}</h2>}
            <ul style={S('margin:0;padding:0;list-style:none;gap:10px;' + (grid ? 'display:grid;grid-template-columns:repeat(auto-fill,minmax(' + grid + 'px,1fr))' : 'display:flex;flex-direction:column'))}>{list.map((s, i) => {
              // Services that "Show all" just revealed ease in one after another.
              const fresh = shown[g.c] && i >= FIRST && !still.current;
              return <li key={s.id} className={fresh ? 'card-in' : undefined} style={{ ...S('flex:0 0 auto'), ...(fresh ? { animationDelay: Math.min(i - FIRST, 8) * 30 + 'ms' } : null) }}>{render(s)}</li>;
            })}</ul>
            {!full && (ghost ? <div aria-hidden="true" className="sk" style={S('border-radius:999px')}><div style={S(MORE + ';visibility:hidden')}>Show all {all}</div></div> : <button type="button" className="ghost" onClick={() => setOpen(g.c, true)} aria-expanded={false} style={S(MORE)}>Show all {all}</button>)}
            {after?.(g.c)}
          </div>
        );
      })}
    </div>
  );
}
