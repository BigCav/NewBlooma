'use client';
// Soft fades where the page scrolls under something that stays put: under a sticky or fixed header (class `fe-t`) and above a bottom bar
// (class `fe-b`). Rendered once in the root layout. The look lives in globals.css ("Fade edges").
//
// Each tagged element finds the scroll area its content moves in, and is marked `data-fe-on` only while content is actually passing under
// it: a header once the list has scrolled (a sticky one once it is stuck), a bottom bar while there is more below. At rest the fades are
// off, so the gap above the first card and below the last one looks exactly as before. The fade takes the colour of the bar it hangs from,
// so content melts into the bar. Nothing here changes layout: the fade is a pseudo-element that ignores taps.
import { useEffect } from 'react';

const SEL = '.fe-t,.fe-b';
const MIN_SCROLLER_PX = 120; // a vertical scroll area is at least this tall (a sideways chip row is not one)

const cache = new WeakMap<HTMLElement, Element>();

function scrolls(el: Element): boolean {
  if (el === document.scrollingElement) return true;
  const o = getComputedStyle(el).overflowY;
  return (o === 'auto' || o === 'scroll') && (el as HTMLElement).clientHeight >= MIN_SCROLLER_PX;
}
/** The first vertical scroll area at or inside `el`, a few levels down. */
function scrollerIn(el: Element, depth = 0): Element | null {
  if (scrolls(el)) return el;
  if (depth >= 3) return null;
  for (const c of Array.from(el.children)) { const f = scrollerIn(c, depth + 1); if (f) return f; }
  return null;
}
function ancestorScroller(el: HTMLElement): Element {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (scrolls(p)) return p;
  return document.scrollingElement || document.documentElement;
}
/** Where the content under `el` scrolls: its own scroll area when it is sticky inside one, else the scroll area beside it (below a header,
 *  above a bottom bar), else the page. */
function findScroller(el: HTMLElement, top: boolean): Element {
  if (getComputedStyle(el).position === 'sticky') return ancestorScroller(el);
  const r = el.getBoundingClientRect();
  let cur: Element | null = el;
  for (let level = 0; cur && cur !== document.body && level < 3; level++, cur = cur.parentElement) {
    for (let s = top ? cur.nextElementSibling : cur.previousElementSibling; s; s = top ? s.nextElementSibling : s.previousElementSibling) {
      const f = scrollerIn(s);
      if (!f) continue;
      const fr = f.getBoundingClientRect();
      // The area has to sit on the right side of the bar (allowing for a 1px overlap), or it is something else on the page.
      if (top ? fr.top >= r.bottom - 2 : fr.bottom <= r.top + 2) return f;
    }
  }
  return ancestorScroller(el);
}

function rgb(c: string): [string, string] | null {
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean);
  if (p.length >= 4 && parseFloat(p[3]) === 0) return null;
  return ['rgb(' + p.slice(0, 3).join(',') + ')', 'rgba(' + p.slice(0, 3).join(',') + ',0)'];
}
/** The bar's own background, or the first one behind it. */
function colourOf(el: HTMLElement): [string, string] {
  for (let p: HTMLElement | null = el; p; p = p.parentElement) { const c = rgb(getComputedStyle(p).backgroundColor); if (c) return c; }
  return ['rgb(255,255,255)', 'rgba(255,255,255,0)'];
}

function paint(el: HTMLElement, sc: Element) {
  const top = el.classList.contains('fe-t');
  const doc = sc === document.scrollingElement;
  const st = sc.scrollTop;
  let on: boolean;
  const pos = getComputedStyle(el).position;
  if (pos !== 'sticky' && pos !== 'fixed' && sc.contains(el)) {
    // It scrolls along with the content (a header at the top of a page that scrolls as a whole, the reply bar on a computer): nothing
    // ever passes under it.
    on = false;
  } else if (top) {
    on = st > 1;
    const cs = getComputedStyle(el);
    if (on && cs.position === 'sticky') {
      // Only while it is stuck: before that the content under it is its own page, not something scrolling past.
      // A sticky row sticks to the scroll area's content edge, inside its top padding.
      const edge = doc ? 0 : sc.getBoundingClientRect().top + sc.clientTop + (parseFloat(getComputedStyle(sc).paddingTop) || 0);
      // Above that spot it is being pushed off by the end of its own section, and the fade would hang over whatever comes next.
      on = Math.abs(el.getBoundingClientRect().top - (edge + (parseFloat(cs.top) || 0))) <= 1;
    } else if (on && sc.querySelector('.fe-t[data-fe-on]')) {
      // A sticky row inside the list (the category chips) is stuck right under this header and has its own fade: one fade, not two.
      on = false;
    }
  } else {
    on = sc.scrollHeight - sc.clientHeight - st > 1;
  }
  if (on !== el.hasAttribute('data-fe-on')) el.toggleAttribute('data-fe-on', on);
}

export function Fades() {
  useEffect(() => {
    let frame = 0, full = true;
    const run = () => {
      frame = 0;
      const els = Array.from(document.querySelectorAll<HTMLElement>(SEL));
      // Sticky rows first, so a header can see whether one under it is showing its own fade.
      els.sort((a, b) => Number(getComputedStyle(b).position === 'sticky') - Number(getComputedStyle(a).position === 'sticky'));
      for (const el of els) {
        let sc = cache.get(el);
        if (full || !sc || !sc.isConnected) {
          const top = el.classList.contains('fe-t');
          sc = findScroller(el, top);
          cache.set(el, sc);
          const [c, c0] = colourOf(el);
          const cs = getComputedStyle(el);
          el.style.setProperty('--fe-c', c);
          el.style.setProperty('--fe-c0', c0);
          // The fade starts where the content is cut off: past the bar's hairline, and past any gap between the bar and its scroll area.
          const r = el.getBoundingClientRect(), fr = sc === document.scrollingElement ? null : sc.getBoundingClientRect();
          const gap = !fr || sc.contains(el) ? 0 : top ? fr.top - r.bottom : r.top - fr.bottom;
          const bw = parseFloat(top ? cs.borderBottomWidth : cs.borderTopWidth) || 0;
          el.style.setProperty('--fe-off', Math.round(bw + Math.min(Math.max(gap, 0), 64)) + 'px');
          // A bar that touches its scroll area: the fade overlaps the hairline and redraws it in the bar's own colour, so the page can't
          // show through a part-pixel seam between the fade and the hairline.
          const touch = bw > 0 && Math.abs(gap) < 1;
          el.style.setProperty('--fe-bw', touch ? bw + 'px' : '0px');
          el.style.setProperty('--fe-line', touch ? (top ? cs.borderBottomColor : cs.borderTopColor) : 'transparent');
        }
        paint(el, sc);
        // The first paint of a bar shows its fade at once (a page opened already scrolled); after that it fades in and out.
        if (!el.hasAttribute('data-fe-ready')) requestAnimationFrame(() => el.setAttribute('data-fe-ready', ''));
      }
      full = false;
    };
    const soon = (all: boolean) => { if (all) full = true; if (!frame) frame = requestAnimationFrame(run); };
    const onScroll = () => soon(false);
    const onChange = () => soon(true);
    const mo = new MutationObserver(onChange);
    mo.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onChange);
    // Lists that open or close with an animation change how far there is to scroll without a scroll or a new element.
    document.addEventListener('transitionend', onScroll, true);
    document.addEventListener('animationend', onChange, true);
    soon(true);
    return () => {
      mo.disconnect();
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onChange);
      document.removeEventListener('transitionend', onScroll, true);
      document.removeEventListener('animationend', onChange, true);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
