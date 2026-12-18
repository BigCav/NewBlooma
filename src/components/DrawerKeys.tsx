'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LIVE, watchLayers } from './layers';
import { ConfirmBox } from './ConfirmBox';
import { S } from '@/app/(dash)/calendar/s';

/** Closes the front-most layer of the open desktop drawer the same way its own close button does. */
function closeFront() {
  // A card payment is working on the terminal: nothing closes the page it is shown on.
  if (document.querySelector('[data-pay-lock]')) return false;
  const top = [...document.querySelectorAll<HTMLElement>(`${LIVE} .sheet, ${LIVE} > [role="dialog"]`)].pop();
  if (!top) return false;
  let btn: HTMLElement | null | undefined;
  if (top.classList.contains('sheet')) {
    const back = top.previousElementSibling;
    // The sheet's backdrop carries data-close (the old wording check stays as a fallback for anything that does not yet).
    btn = back instanceof HTMLButtonElement && (back.hasAttribute('data-close') || (back.getAttribute('aria-label') ?? '').startsWith('Close')) ? back : top.querySelector<HTMLElement>('[data-close], button[aria-label^="Close"]');
  } else {
    // A page-style drawer: its Close (X) button, or its Back button when it has no X on this step.
    btn = [...top.querySelectorAll<HTMLElement>('[data-close], button[aria-label="Close"]')].find((b) => !b.closest('.sheet')) ?? top.querySelector<HTMLElement>('button[aria-label="Back"]');
  }
  if (!btn) return false;
  btn.click();
  return true;
}

/**
 * Desktop drawers: Esc and a click on the blurred area close the front layer, whatever kind of page it is.
 * Rendered once in the root layout. It also starts the watcher (components/layers.ts) that plays every sheet, page and drawer out in
 * reverse when it closes, on phones and computers.
 */
export function DrawerKeys() {
  const router = useRouter();
  // Where a link was taking the person while the terminal was working: asked about in Blooma's own box, not the browser's.
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeFront()) e.preventDefault();
    };
    const g = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.classList?.contains('m-drawer') && !t.classList.contains('m-drawer-out')) closeFront();
    };
    // Following a link away while the terminal is working: say what happens first, and stay if the person changes their mind.
    const leave = (e: MouseEvent) => {
      if (!document.querySelector('[data-pay-lock]')) return;
      const a = (e.target as HTMLElement).closest?.('a[href]');
      if (a) { e.preventDefault(); e.stopPropagation(); setLeaveTo(a.getAttribute('href')); }
    };
    window.addEventListener('keydown', f);
    window.addEventListener('click', leave, true);
    window.addEventListener('click', g);
    const wide = window.matchMedia('(min-width:901px)');
    const calm = window.matchMedia('(prefers-reduced-motion:reduce)');
    const stop = watchLayers(document, { wide: () => wide.matches, calm: () => calm.matches, path: () => window.location.pathname });
    return () => { window.removeEventListener('keydown', f); window.removeEventListener('click', leave, true); window.removeEventListener('click', g); stop(); };
  }, []);
  useEffect(() => {
    if (!leaveTo) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); setLeaveTo(null); } };
    window.addEventListener('keydown', esc, true);
    return () => window.removeEventListener('keydown', esc, true);
  }, [leaveTo]);
  if (!leaveTo) return null;
  return (
    <div style={S('position:fixed;left:0;right:0;top:0;bottom:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(14,17,22,0.4);font-family:var(--font-geist-sans),system-ui,sans-serif;color:#0E1116')}>
      <div style={S('width:min(400px,100%);border-radius:24px;background:#FFFFFF')}>
        <ConfirmBox label="Leave this page?" title="Leave while the terminal is working?" body="Leaving does not stop the card payment, but you will not see the result here." action="Leave page" keep="Stay" onKeep={() => setLeaveTo(null)} onAction={() => { const to = leaveTo; setLeaveTo(null); if (to) router.push(to); }} />
      </div>
    </div>
  );
}
