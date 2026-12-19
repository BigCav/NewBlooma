// Moving between a salon's page and its booking steps.
// Opening: the booking screen (its loading shimmer) slides in from the right over the salon page, which stays still underneath. The real
// step only replaces the shimmer once the shimmer has been on screen long enough to read, and then fades in over it in place.
// Closing: a still copy of the booking screen sits on top while the salon page draws underneath, then slides away to the right.

// TEMP-SLOWMO: ?slowmo=1 on the salon page plays these moves ten times slower, for checking frame by frame. To be removed.
const K = () => { try { if (/slowmo=1/.test(location.search)) sessionStorage.setItem('bk-slow', '1'); const on = sessionStorage.getItem('bk-slow') === '1'; document.documentElement.classList.toggle('slowmo', on); return on ? 10 : 1; } catch { return 1; } };
/** How long the booking screen takes to slide in (matches --t-slow). */
export const SLIDE_IN_MS = 300;
export const slideIn = () => SLIDE_IN_MS * K();
/** How long the shimmer stays fully on screen, once settled, before the real step fades in over it. */
const SHIMMER_MIN = 320;

type Sk = { settled: number };
const w = () => window as unknown as { __bkSk?: Sk };

/** Note when the loading shimmer is (or will be) settled on screen. Unless forced, an earlier note wins (the slide-in's note is the true one). */
export function markShimmer(settled: number, force = false) {
  if (typeof window === 'undefined') return;
  if (force || !w().__bkSk) w().__bkSk = { settled };
}

/** How much longer the shimmer should stay up, in ms, and forget the note. With no note (the page was opened straight from a link and the
 *  shimmer came with the first paint) it counts from the first paint. */
export function shimmerLeft(): number {
  const now = performance.now();
  const n = w().__bkSk;
  w().__bkSk = undefined;
  const fcp = (performance.getEntriesByName('first-contentful-paint')[0] as PerformanceEntry | undefined)?.startTime ?? 0;
  const settled = n ? n.settled : fcp;
  return Math.max(0, settled + SHIMMER_MIN * K() - now);
}

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Leaves the booking screen by sliding a still copy of it away once `ready()` says the page underneath has drawn (or after a second and
 *  a half, whatever happens). The copy keeps the scroll positions and typed values of the real one, and plays none of its own animations. */
export function slideAway(root: HTMLElement, ready: () => boolean) {
  const r = root.getBoundingClientRect();
  const wrap = document.createElement('div');
  wrap.className = 'bk-ghost';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.setAttribute('inert', '');
  const copy = root.cloneNode(true) as HTMLElement;
  copy.style.position = 'absolute';
  copy.style.margin = '0';
  copy.style.top = r.top + 'px';
  copy.style.left = r.left + 'px';
  copy.style.width = r.width + 'px';
  copy.style.height = r.height + 'px';
  wrap.appendChild(copy);
  document.body.appendChild(wrap);
  const a = root.querySelectorAll<HTMLElement>('*'), b = copy.querySelectorAll<HTMLElement>('*');
  for (let i = 0; i < a.length && i < b.length; i++) {
    if (a[i].scrollTop || a[i].scrollLeft) { b[i].scrollTop = a[i].scrollTop; b[i].scrollLeft = a[i].scrollLeft; }
    if (a[i] instanceof HTMLInputElement || a[i] instanceof HTMLTextAreaElement) (b[i] as HTMLInputElement).value = (a[i] as HTMLInputElement).value;
  }
  const t0 = performance.now();
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    if (reducedMotion()) { wrap.remove(); return; }
    wrap.classList.add('bk-ghost-out');
    wrap.addEventListener('animationend', () => wrap.remove(), { once: true });
    window.setTimeout(() => wrap.remove(), 600 * K());
  };
  // Wait for the page underneath, then two more frames so it has painted with its scroll put back.
  const tick = () => {
    if (done) return;
    if (ready()) { requestAnimationFrame(() => requestAnimationFrame(go)); return; }
    if (performance.now() - t0 > 1500) { go(); return; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
