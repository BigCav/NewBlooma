// Opening the booking steps: the full loading skeleton eases in the moment a service or Book now is tapped (loading.tsx), stays long
// enough to read, and then the real step fades in over it (BookFlow). These keep the timing between the two screens.

/** How long the skeleton takes to ease in (.bk-push, --t-slow). */
const PUSH = 300;
/** How long the skeleton stays fully on screen, once in, before the real step fades in over it. */
const SHIMMER_MIN = 320;

type Sk = { start: number };
const w = () => window as unknown as { __bkSk?: Sk };

/** Note when the loading skeleton started to ease in. */
export function markShimmer(start: number) {
  if (typeof window === 'undefined') return;
  w().__bkSk = { start };
}

/** How far into its ease-in the loading skeleton is, in ms, so the copy kept on top of the real step carries on from the same point; 0 when
 *  it has finished or there is none. */
export function shimmerLead(): number {
  if (typeof window === 'undefined') return 0;
  const n = w().__bkSk;
  if (!n) return 0;
  const t = performance.now() - n.start;
  return t > 0 && t < PUSH ? t : 0;
}

/** How much longer the skeleton should stay up, in ms, and forget the note. With no note (the steps were opened straight from a link and the
 *  skeleton came with the first paint) it counts from the first paint. */
export function shimmerLeft(): number {
  const now = performance.now();
  const n = w().__bkSk;
  w().__bkSk = undefined;
  const fcp = (performance.getEntriesByName('first-contentful-paint')[0] as PerformanceEntry | undefined)?.startTime ?? 0;
  const settled = n ? n.start + PUSH : fcp;
  return Math.max(0, settled + SHIMMER_MIN - now);
}

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
