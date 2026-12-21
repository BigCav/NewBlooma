'use client';
// The frame of the client's account pages (sign in, forgot password, new password, and the signed-in account), drawn like the salon page and
// the booking steps: the same width, the round back button with the salon's name beside it, the same title size and white cards.
// It also carries the moves: arriving from the salon page the loading placeholder slides in from the right and the real page fades in over
// it, and the back button slides the page out to the right while the salon page comes back in from the left, scrolled where it was.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type MutableRefObject, type ReactNode } from 'react';
import { S } from '@/app/(dash)/calendar/pickers';
import { BACK, RING } from '@/components/ui';
import { keep, kept } from '../returning';
import { AcctSkeleton, skelLeft } from './Skeleton';
import { OpenPill } from '../parts';

/** "Open now" in the header, at its computer or phone size. */
export function HeadPill({ open }: { open: { now: boolean; title: string } | null }) {
  if (!open) return null;
  return <span style={S('flex:0 0 auto;display:flex')}><span className="only-d"><OpenPill open={open.now} title={open.title} /></span><span className="only-m"><OpenPill open={open.now} title={open.title} m /></span></span>;
}

/** A link on to the booking steps or the appointment slides the page out to the left, as from the salon page. */
export function leaveOnLink(e: MouseEvent<HTMLDivElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const href = (e.target as HTMLElement).closest('a[href]')?.getAttribute('href') ?? '';
  if (!/\/book(\?|$)/.test(href) && !/^\/manage\/[^/]+$/.test(href)) return;
  const root = e.currentTarget;
  root.classList.add('bk-leave');
  window.setTimeout(() => root.classList.remove('bk-leave'), 1500);
}

/** The white card on the right of these pages. */
export const SIDE_CARD = 'box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:18px';

/** The page title and the line under it, the size of a booking step's title. */
export function AcctTitle({ title, sub }: { title: string; sub?: ReactNode }) {
  return (
    <div style={S('min-width:0')}>
      <h1 className="acct-title" style={S('margin:0;line-height:1.1;font-weight:600;letter-spacing:-0.03em')}>{title}</h1>
      {!!sub && <p style={S('margin:6px 0 0;color:#5E6673;font-size:15px;line-height:1.45;overflow-wrap:anywhere')}>{sub}</p>}
    </div>
  );
}

export function AcctFrame({ slug, salon, area, signedIn, action, bar, back: backTo, homeRef, onClickCapture, children }: {
  slug: string; salon: string; area: string; action?: ReactNode; children: ReactNode;
  /** Left out by the appointment page, which is no sign of whether anyone is signed in. */
  signedIn?: boolean;
  /** Buttons pinned to the bottom of a phone's screen. The page then scrolls above them, like the salon page. */
  bar?: ReactNode;
  /** Where the round back button goes instead of the salon page (a step inside the page). */
  back?: { onClick: () => void; label: string } | null;
  /** Filled with the move back to the salon page, for a button lower down. */
  homeRef?: MutableRefObject<() => void>;
  onClickCapture?: (e: MouseEvent<HTMLDivElement>) => void;
}) {
  const router = useRouter();
  // Where this page was opened from: the salon page keeps its own place, so closing steps back to it rather than loading it again.
  const from = useRef<string | null>(null);
  useLayoutEffect(() => { from.current = kept('bk-from'); keep('bk-from', null); if (signedIn !== undefined) keep('acct-in', signedIn ? '1' : '0'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (signedIn !== undefined) keep('acct-in', signedIn ? '1' : '0'); }, [signedIn]);

  // The loading placeholder stays on top until it has been on screen long enough to read, then fades off over the real page.
  const [veil, setVeil] = useState<'' | 'on' | 'out'>('');
  const veilFor = useRef(!!signedIn);
  const lead = useRef(0);
  useLayoutEffect(() => {
    const n = skelLeft();
    if (n === null) return;
    veilFor.current = n.signedIn; lead.current = n.lead;
    setVeil('on');
    const a = window.setTimeout(() => setVeil('out'), n.left);
    const b = window.setTimeout(() => setVeil(''), n.left + 220);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, []);

  const leaving = useRef(false);
  const home = () => {
    if (leaving.current) return;
    leaving.current = true;
    keep('bk-back', slug);
    const back = from.current === '/b/' + slug && window.history.length > 1;
    if (!back) { router.push('/b/' + slug); window.setTimeout(() => { leaving.current = false; }, 2500); return; }
    const root = document.querySelector('.acct-root');
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { router.back(); return; }
    root.classList.add('bk-close');
    window.setTimeout(() => router.back(), 250);
    // If the move is slow or does not happen, the page comes back rather than staying hidden.
    window.setTimeout(() => { root.classList.remove('bk-close'); leaving.current = false; }, 2500);
  };

  if (homeRef) homeRef.current = home;

  return (<>
    <div className={'cal-root acct-root' + (bar ? ' has-bar' : '')} onClickCapture={onClickCapture} style={S('min-height:100dvh;background:#F4F5F7;color:#0E1116;font-family:var(--font-geist-sans),system-ui,sans-serif;font-size:14px;line-height:1.4')}>
      <div className="acct-scroll"><div className="acct-wrap">
        <header style={S('display:flex;align-items:center;justify-content:space-between;gap:16px')}>
          <div style={S('display:flex;align-items:center;gap:14px;min-width:0')}>
            <button type="button" className="ghost" onClick={backTo ? backTo.onClick : home} aria-label={backTo ? backTo.label : `Back to ${salon}`} style={S(RING)}>{BACK}</button>
            <div style={S('min-width:0')}>
              <Link href={'/b/' + slug} className="acct-name" style={S('display:block;line-height:1.15;font-weight:600;letter-spacing:-0.03em;color:#0E1116;text-decoration:none;overflow-wrap:anywhere')}>{salon}</Link>
              {!!area && <div className="acct-area" style={S('margin-top:3px;color:#5E6673;overflow-wrap:anywhere')}>{area}</div>}
            </div>
          </div>
          {action}
        </header>
        {children}
      </div></div>
      {bar && <div className="only-m fe-b acct-bar">{bar}</div>}
    </div>
    {veil && <div className={'bk-veil' + (veil === 'out' ? ' bk-veil-out' : '')} aria-hidden><AcctSkeleton signedIn={veilFor.current} slide={lead.current > 0} delay={lead.current} /></div>}
  </>);
}
