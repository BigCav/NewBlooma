'use client';
// Tap and click feedback for the whole site, in one place. Rendered once in the root layout.
//
// A pure CSS :active state barely shows on phones: Chrome on Android holds it back while it works out whether a touch is a scroll,
// and a quick tap lifts again before it paints. So this marks the element being pressed with `data-press` and keeps the mark on for
// at least PRESS_MIN_MS, however quick the tap. The look lives in globals.css ("Press feedback").
//
// It also marks a link that is opening another page, and a form that is sending, with `data-busy` until the new page shows, and puts
// a thin bar along the top of the screen meanwhile. A busy link or form takes no second tap, so a double tap can't fire twice.
import { useEffect, useRef } from 'react';

const TAPPABLE = [
  'a[href]', 'button', 'summary', '[role=button]', '[role=tab]', '[role=option]', '[role=menuitem]', '[role=switch]',
  '[role=checkbox]', '[role=radio]', 'label:has(>input[type=checkbox])', 'label:has(>input[type=radio])', '.s-row', '.s-card',
].join(',');
const PRESS_MIN_MS = 150;   // how long a tap stays visibly pressed, at the least
const TOUCH_DELAY_MS = 50;  // a touch waits this long before tinting, so starting a scroll doesn't flash every row it crosses
const MOVE_PX = 8;          // moving further than this is a scroll or a drag, not a tap
const BUSY_MAX_MS = 10000;  // a busy mark clears after this even if nothing changed, so nothing stays stuck

type Kind = 'pill' | 'wide' | 'flat' | 'text';

function pressable(t: EventTarget | null): HTMLElement | null {
  if (!(t instanceof Element)) return null;
  const el = t.closest<HTMLElement>(TAPPABLE);
  if (!el || el.matches(':disabled,[disabled],[aria-disabled=true],[data-close],[aria-hidden=true],[data-nopress],[data-busy]')) return null;
  return el;
}

/** Rounded buttons and cards shrink a touch; full-width rows and plain areas only tint; inline text links just fade. */
function kindOf(el: HTMLElement): Kind {
  const cs = getComputedStyle(el);
  if (cs.display === 'inline') return 'text';
  if (parseFloat(cs.borderTopLeftRadius) <= 0) return 'flat';
  return el.getBoundingClientRect().width > 320 ? 'wide' : 'pill';
}

/** A link click that will open another page in this tab (not a new tab, a download, an anchor on this page or the page itself). */
function navigatingLink(e: MouseEvent): HTMLAnchorElement | null {
  // Not checked: defaultPrevented, because a Next.js Link always prevents the browser's own navigation and routes itself.
  // A click that something stops altogether (the "payment still in progress" check) never reaches this listener.
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null;
  if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return null;
  let to: URL;
  try { to = new URL(a.href, location.href); } catch { return null; }
  if (to.origin !== location.origin || to.pathname.startsWith('/api/')) return null; // another site, or a file the browser downloads
  const here = new URL(location.href);
  if (to.pathname === here.pathname && to.search === here.search) return null; // same page, or only an anchor on it
  return a;
}

export function Press() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let pressed: HTMLElement | null = null;
    let downAt = 0;
    let start = { x: 0, y: 0 };
    let applyTimer = 0;
    let releaseTimer = 0;

    const apply = (el: HTMLElement) => { el.dataset.press = kindOf(el); };
    const clear = () => {
      window.clearTimeout(applyTimer); window.clearTimeout(releaseTimer);
      if (pressed) delete pressed.dataset.press;
      pressed = null;
    };
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      clear();
      const el = pressable(e.target);
      if (!el) return;
      pressed = el; downAt = performance.now(); start = { x: e.clientX, y: e.clientY };
      if (e.pointerType === 'touch') applyTimer = window.setTimeout(() => pressed === el && apply(el), TOUCH_DELAY_MS);
      else apply(el);
    };
    const move = (e: PointerEvent) => {
      if (pressed && e.isPrimary && Math.hypot(e.clientX - start.x, e.clientY - start.y) > MOVE_PX) clear();
    };
    const up = (e: PointerEvent) => {
      if (!pressed || !e.isPrimary) return;
      const el = pressed;
      window.clearTimeout(applyTimer);
      if (!el.dataset.press) apply(el); // a tap quicker than the touch delay still shows
      const left = Math.max(0, PRESS_MIN_MS - (performance.now() - downAt));
      releaseTimer = window.setTimeout(() => { if (pressed === el) clear(); }, left);
    };

    // Busy: a link opening another page, or a form sending. Cleared when the address changes, the form shows a result, or the time runs out.
    const busy = new Set<HTMLElement>();
    let busyFrom = '';
    let busySince = 0;
    let poll = 0;
    const observers = new Map<HTMLElement, MutationObserver>();
    const showBar = (on: boolean) => { const b = bar.current; if (b) b.dataset.on = on ? '1' : ''; };
    const unbusy = (el: HTMLElement) => {
      delete el.dataset.busy; el.removeAttribute('aria-busy'); busy.delete(el);
      observers.get(el)?.disconnect(); observers.delete(el);
      if (!busy.size) { window.clearInterval(poll); poll = 0; showBar(false); }
    };
    const unbusyAll = () => { for (const el of [...busy]) unbusy(el); };
    const markBusy = (el: HTMLElement) => {
      el.dataset.busy = '1'; el.setAttribute('aria-busy', 'true'); busy.add(el);
      busyFrom = location.href; busySince = performance.now();
      showBar(true);
      if (!poll) poll = window.setInterval(() => {
        if (location.href !== busyFrom || performance.now() - busySince > BUSY_MAX_MS) unbusyAll();
        else for (const b of [...busy]) if (!b.isConnected) unbusy(b);
      }, 100);
    };

    const click = (e: MouseEvent) => {
      const a = navigatingLink(e);
      if (a) markBusy(a);
    };
    // A second tap on a link or form that is already busy goes nowhere.
    const guardClick = (e: MouseEvent) => {
      const t = e.target instanceof Element ? e.target.closest<HTMLElement>('a[data-busy],button[data-busy],input[data-busy]') : null;
      if (t) { e.preventDefault(); e.stopPropagation(); }
    };
    const submit = (e: SubmitEvent) => {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.dataset.busy) { e.preventDefault(); e.stopPropagation(); return; }
      const btn = (e.submitter as HTMLElement | null) ?? form.querySelector<HTMLElement>('button:not([type=button]),input[type=submit]');
      // Marked once the event has gone through, so a form whose own code stops it (a check that failed) isn't marked at all.
      window.setTimeout(() => {
        // An error already on show means the form checked itself and sent nothing, so the next tap must work.
        if (!form.isConnected || form.querySelector('[role=alert]')) return;
        markBusy(form);
        if (btn && btn.isConnected) markBusy(btn);
        // The form's own code showing a result (an error, its own "Please wait…") ends our busy mark.
        const mo = new MutationObserver((recs) => {
          if (recs.some((r) => r.type !== 'attributes' || !['data-busy', 'aria-busy', 'data-press'].includes(r.attributeName ?? ''))) {
            unbusy(form); if (btn) unbusy(btn);
          }
        });
        mo.observe(form, { subtree: true, childList: true, characterData: true, attributes: true });
        observers.set(form, mo);
      }, 0);
    };
    const pageshow = () => { clear(); unbusyAll(); };

    document.addEventListener('pointerdown', down, { capture: true, passive: true });
    document.addEventListener('pointermove', move, { capture: true, passive: true });
    document.addEventListener('pointerup', up, { capture: true, passive: true });
    document.addEventListener('pointercancel', clear, { capture: true, passive: true });
    window.addEventListener('click', guardClick, { capture: true });
    window.addEventListener('submit', submit, { capture: true });
    document.addEventListener('click', click); // bubble: after the page's own handlers
    window.addEventListener('pageshow', pageshow);
    window.addEventListener('blur', clear);
    return () => {
      clear(); unbusyAll();
      document.removeEventListener('pointerdown', down, { capture: true });
      document.removeEventListener('pointermove', move, { capture: true });
      document.removeEventListener('pointerup', up, { capture: true });
      document.removeEventListener('pointercancel', clear, { capture: true });
      window.removeEventListener('click', guardClick, { capture: true });
      window.removeEventListener('submit', submit, { capture: true });
      document.removeEventListener('click', click);
      window.removeEventListener('pageshow', pageshow);
      window.removeEventListener('blur', clear);
    };
  }, []);

  return <div ref={bar} className="nav-bar" aria-hidden="true" />;
}
