'use client';
// The only JavaScript behind a page's entrance. The animation itself is CSS (see "Motion" in globals.css): one fade that runs whenever
// an `enter` class appears on the page's stable container. This file puts that class back on at every route change, and when a
// whole-page view (sign-in mode, setup step, desktop checkout step) changes, then takes it off again once the fade is over.
// The class goes on before the browser paints, so the new page is never seen at full strength and then faded in.
import { useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const KEEP_MS = 400; // the fade is --t-base (0.2s); the class stays a little longer, then comes off
const timers = new WeakMap<Element, number>();

/** The one element that fades: the dashboard's `.main` (its rail, submenu and tab bar stay still), otherwise the page inside `#app`. */
function stage(): HTMLElement | null {
  return document.querySelector<HTMLElement>('#app > .shell > .main') ?? document.getElementById('app');
}

function release(el: Element, ms: number) {
  const t = timers.get(el);
  if (t) window.clearTimeout(t);
  timers.set(el, window.setTimeout(() => { el.classList.remove('enter', 'whole'); timers.delete(el); }, ms));
}

/** Plays the fade on the element (starting it over if it is still running). */
function fade(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove('enter');
  void el.offsetWidth; // lets the browser see the class gone, so adding it back starts the fade again
  el.classList.add('enter');
  release(el, KEEP_MS);
}

/** For a view that fills the whole page (sign-in modes, setup steps, the desktop booking page): fades the page whenever `key` changes.
 *  Nothing happens for the first key, and `ready` holds that first key back until the view knows what it is (the booking page learns
 *  whether it is on a phone only after it has mounted). */
export function useAppEnter(key: unknown, ready = true) {
  const seen = useRef<unknown>(undefined);
  const has = useRef(false);
  useLayoutEffect(() => {
    if (!ready) return;
    if (!has.current) { has.current = true; seen.current = key; return; }
    if (Object.is(seen.current, key)) return;
    seen.current = key;
    fade(stage());
  }, [key, ready]);
}

/** Rendered once in the root layout: the page fades in once on every route change. A page that arrives late behind its loading
 *  placeholder swaps in place; the fade belongs to the container, so nothing restarts it. */
export function AppEnter() {
  const path = usePathname();
  const last = useRef(path);
  const inShell = useRef(false); // was the dashboard already on screen?
  useLayoutEffect(() => {
    const app = document.getElementById('app');
    const shell = !!app?.querySelector(':scope > .shell'); const arrived = shell && !inShell.current;
    inShell.current = shell;
    if (last.current === path) {
      // First load: the server sent `enter` on the container, so the first paint already fades; this only takes the class off afterwards.
      for (const el of [document.getElementById('app'), document.querySelector('#app > .shell > .main')]) if (el?.classList.contains('enter')) release(el, KEEP_MS);
      return;
    }
    last.current = path;
    if (arrived && app) { // from sign-in: the rail and the page fade in together, once
      app.querySelector(':scope > .shell > .main')?.classList.remove('enter');
      app.classList.add('whole'); fade(app);
    }
    else fade(stage());
  }, [path]);
  return null;
}
