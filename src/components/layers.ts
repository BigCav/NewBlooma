// Closing animations for sheets, full-page dialogs and the desktop drawer. React unmounts a layer the instant its state flips, so
// there is nothing left to animate: this watches the document, and when a layer has really been closed it puts a copy of it back
// where it was, plays the opening in reverse, and removes the copy. (The "ghost" is a visual only: it takes no taps, no focus, and
// screen readers skip it.) The opening and closing motion itself is CSS: see "Layers" in globals.css.
//
// A layer is marked in its markup with data-layer: "up" (a sheet that slides up from the bottom; BottomSheet's .sheet), "right" (a
// drill-in page with a back arrow, that slides in from the right; the role="dialog" pages built on PAGE) or "fade" (a small modal).

export const LIVE = '.m-drawer:not(.m-drawer-out)';
const LAYER = '[data-layer]';
export const GHOST_MS = 300; // a little over --t-close (0.26s), the length of every closing animation

type Opts = { wide: () => boolean; calm: () => boolean; path: () => string };

const isEl = (n: unknown): n is HTMLElement => !!n && (n as Node).nodeType === 1;
/** One of our own closing copies. */
const isCopy = (n: HTMLElement) => n.classList.contains('layer-ghost') || n.classList.contains('m-drawer-out') || n.classList.contains('sheet-out');

/** Layers that are not inside another layer of the same subtree. */
function topLayers(root: HTMLElement): HTMLElement[] {
  if (root.matches(LAYER)) return [root];
  return [...root.querySelectorAll<HTMLElement>(LAYER)].filter((e) => { const up = e.parentElement?.closest(LAYER); return !up || !root.contains(up); });
}

/** What can close as a phone layer: a layer itself, BottomSheet's wrapper (backdrop + sheet), or a drawer wrapper around layers. */
function phoneLayer(n: HTMLElement) {
  if (n.matches(LAYER)) return true;
  const k = n.children;
  if (k.length === 2 && k[0].hasAttribute('data-close') && k[1].matches(LAYER)) return true;
  return n.classList.contains('m-drawer') && !!n.querySelector(LAYER);
}

/** Starts watching. Returns the function that stops it. */
export function watchLayers(doc: Document, o: Opts): () => void {
  const win = doc.defaultView!;
  // A removed element reports a scroll position of 0, so the position of everything that scrolls is kept as it happens.
  const scrolls = new WeakMap<Element, { top: number; left: number }>();
  const onScroll = (e: Event) => { const t = e.target; if (isEl(t)) scrolls.set(t, { top: t.scrollTop, left: t.scrollLeft }); };
  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });

  let lastPath = o.path();

  /** A copy of a removed element, with what the person had typed and scrolled, that nothing can reach or hear. */
  const ghostOf = (n: HTMLElement) => {
    const ghost = n.cloneNode(true) as HTMLElement;
    const from = [n, ...n.querySelectorAll<HTMLElement>('*')], to = [ghost, ...ghost.querySelectorAll<HTMLElement>('*')];
    const scrolled: [HTMLElement, { top: number; left: number }][] = [];
    for (let i = 0; i < from.length && i < to.length; i++) {
      const a = from[i], b = to[i];
      // Duplicate ids would break label and aria links in the page underneath; names would pull radio buttons out of its groups.
      b.removeAttribute('id'); b.removeAttribute('name'); b.removeAttribute('autofocus');
      if (a instanceof HTMLInputElement && b instanceof HTMLInputElement) { if (a.type !== 'file') b.value = a.value; b.checked = a.checked; }
      else if (a instanceof HTMLTextAreaElement && b instanceof HTMLTextAreaElement) b.value = a.value;
      else if (a instanceof HTMLSelectElement && b instanceof HTMLSelectElement) b.selectedIndex = a.selectedIndex;
      const s = scrolls.get(a); if (s && (s.top || s.left)) scrolled.push([b, s]);
    }
    ghost.classList.add('layer-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    topLayers(ghost).forEach((r) => r.classList.add('layer-out'));
    return { ghost, scrolled };
  };
  const place = (host: HTMLElement, before: Node | null, g: { ghost: HTMLElement; scrolled: [HTMLElement, { top: number; left: number }][] }) => {
    host.insertBefore(g.ghost, before && before.parentNode === host ? before : null);
    for (const [el, s] of g.scrolled) { el.scrollTop = s.top; el.scrollLeft = s.left; }
    win.setTimeout(() => g.ghost.remove(), GHOST_MS);
  };

  /** A desktop closing copy: a swapped-in panel closes like any other. */
  const plain = (g: HTMLElement) => { [g, ...g.querySelectorAll('[data-swap]')].forEach((e) => e.removeAttribute('data-swap')); return g; };

  const mo = new win.MutationObserver((list) => {
    // A route change replaces the page: anything still playing out belongs to the old one, and nothing new may be copied over the new one.
    const path = o.path();
    const routed = path !== lastPath;
    lastPath = path;
    if (routed) doc.querySelectorAll('.layer-ghost,.m-drawer-out,.sheet-out').forEach((g) => g.remove());
    if (routed || o.calm() || doc.querySelector('#app.enter,#app>.shell>.main.enter')) return;
    const wide = o.wide();

    // Layers that came in during this same batch: a layer going out beside one coming in is a swap (one page replacing another), not a close.
    const taken = new Set<Node>();
    for (const m of list) m.addedNodes.forEach((a) => { if (isEl(a) && !isCopy(a) && (a.matches(LAYER) || a.querySelector(LAYER))) taken.add(m.target); });

    // On a computer that swap happens inside a panel that stays open: the new layer is marked so that only what is inside it moves (globals.css).
    const layerIn = (n: Node) => (!isEl(n) || isCopy(n) ? null : n.matches(LAYER) ? n : n.querySelector<HTMLElement>(LAYER));
    if (wide) {
      for (const host of taken) {
        if (!isEl(host) || !host.matches(LIVE)) continue;
        const own = list.filter((m) => m.target === host);
        if (!own.some((m) => [...m.removedNodes].some((n) => !n.isConnected && layerIn(n)))) { taken.delete(host); continue; }
        host.setAttribute('data-swap', '');
        for (const m of own) m.addedNodes.forEach((a) => { if (a.isConnected) layerIn(a)?.setAttribute('data-swap', ''); });
      }
    }

    for (const m of list) {
      m.removedNodes.forEach((n) => {
        // Not an element, moved rather than removed, already a copy, or a placeholder that the real thing replaces in the same place.
        if (!isEl(n) || n.isConnected || isCopy(n) || n.hasAttribute('data-instant')) return;
        const host = m.target instanceof win.HTMLElement ? m.target : null;

        // A small modal: fades both ways, on every screen size.
        if (n.matches('[data-layer=fade]')) {
          if (!host || !host.isConnected || taken.has(host)) return;
          place(host, m.nextSibling, ghostOf(n));
          return;
        }

        if (wide) {
          // The desktop drawer, and a sheet inside it: copied back and played out to the right.
          if (n.classList.contains('m-drawer')) {
            const ghost = plain(n.cloneNode(true) as HTMLElement);
            ghost.classList.add('m-drawer-out');
            ghost.setAttribute('aria-hidden', 'true');
            doc.body.appendChild(ghost);
            win.setTimeout(() => ghost.remove(), GHOST_MS);
            return;
          }
          if (!host || !host.isConnected || !host.closest(LIVE) || n.querySelector('.m-drawer')) return;
          if (taken.has(host) && host.matches(LIVE)) return;
          const backdrop = n.tagName === 'BUTTON' && (n.hasAttribute('data-close') || (n.getAttribute('aria-label') ?? '').startsWith('Close'));
          // A page over another page of the same panel (Edit times over a timesheet).
          const over = n.matches('[data-layer=right]') && host.matches(LIVE) && !!host.querySelector(':scope>[role="dialog"]:not(.sheet-out)');
          if (!backdrop && !over && !n.matches('.sheet') && !n.querySelector('.sheet')) return;
          const ghost = plain(n.cloneNode(true) as HTMLElement);
          ghost.classList.add('sheet-out');
          ghost.setAttribute('aria-hidden', 'true');
          host.insertBefore(ghost, m.nextSibling && m.nextSibling.parentNode === host ? m.nextSibling : null);
          win.setTimeout(() => ghost.remove(), GHOST_MS);
          return;
        }

        // A phone: sheets slide down, drill-in pages slide out to the right.
        if (!host || !host.isConnected || host.closest('.only-d,.layer-ghost') || taken.has(host) || !phoneLayer(n)) return;
        place(host, m.nextSibling, ghostOf(n));
      });
    }
  });
  mo.observe(doc.body, { childList: true, subtree: true });
  return () => { mo.disconnect(); doc.removeEventListener('scroll', onScroll, true); };
}
