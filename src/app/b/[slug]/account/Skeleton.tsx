'use client';
// The account page in placeholder grey, laid out on the same frame as the real page (Frame.tsx), so each placeholder sits where its real
// part lands. It slides in from the right the moment Sign in or the account button is tapped (loading.tsx), then stays on top of the
// real page until it has been on screen long enough to read, and fades off.
import { S } from '@/app/(dash)/calendar/pickers';

/** How long the placeholder takes to slide in (.bk-push, --t-slow), and how long it stays fully on screen after that. */
const PUSH = 300, HOLD = 260;
type Mark = { start: number; signedIn: boolean };
const w = () => window as unknown as { __acctSk?: Mark };

/** Note that the placeholder started to slide in, and which page it drew. */
export function markSkel(signedIn: boolean) { w().__acctSk = { start: performance.now(), signedIn }; }
/** How much longer it should stay up, in ms, and which page it drew; null when no placeholder was shown (a direct visit). Forgets the note. */
export function skelLeft(): { left: number; lead: number; signedIn: boolean } | null {
  const n = w().__acctSk;
  w().__acctSk = undefined;
  if (!n) return null;
  const t = performance.now() - n.start;
  // lead: how far into its slide the placeholder is, so the copy kept on top carries on from the same point.
  return { left: Math.max(0, PUSH + HOLD - t), lead: t > 0 && t < PUSH ? t : 0, signedIn: n.signedIn };
}

const bar = (w: string | number, h: number, r = 999) => <div className="sk" style={S(`flex:0 0 auto;width:${typeof w === 'number' ? w + 'px' : w};height:${h}px;border-radius:${r}px`)} />;
const box = (h: number, r = 16) => <div className="sk" style={S(`flex:0 0 auto;height:${h}px;border-radius:${r}px`)} />;
const CARD = 'box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;display:flex;flex-direction:column;gap:16px';

/** `slide` eases it in from the right; `delay` (ms) starts that part way through, for the copy that carries on from the one already showing. */
export function AcctSkeleton({ signedIn, slide = true, delay = 0 }: { signedIn: boolean; slide?: boolean; delay?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading your account" className={'cal-root acct-root' + (slide ? ' bk-push' : '')} style={S('min-height:100dvh;background:#F4F5F7' + (slide && delay ? ';animation-delay:-' + Math.round(delay) + 'ms' : ''))}>
      <div className="acct-wrap">
        <div style={S('display:flex;align-items:center;justify-content:space-between;gap:16px')}>
          <div style={S('display:flex;align-items:center;gap:14px')}>
            <div style={S('flex:0 0 44px;width:44px;height:44px;box-sizing:border-box;border-radius:999px;border:1px solid #E6E8EC;background:#FFFFFF')} />
            <div style={S('display:flex;flex-direction:column;gap:7px')}>{bar(130, 20)}{bar(100, 13)}</div>
          </div>
          {signedIn && bar(112, 44)}
        </div>
        <div style={S('display:flex;flex-direction:column;gap:10px')}>{bar(signedIn ? 230 : 120, 32, 12)}{bar(signedIn ? 260 : 300, 15)}</div>
        <div className="acct-cols">
          <div className="acct-main">
            {signedIn ? <>
              <div className="acct-card" style={S(CARD)}>{bar(220, 20, 8)}{box(150, 20)}</div>
              <div className="acct-card" style={S(CARD)}>{bar(110, 20, 8)}{box(46, 12)}{box(46, 12)}</div>
            </> : (
              <div className="acct-card" style={S(CARD)}>{box(66)}{box(66)}<div style={S('display:flex;justify-content:flex-end')}>{bar(120, 14)}</div>{box(52, 999)}{box(68)}</div>
            )}
          </div>
          <div className={'acct-aside' + (signedIn ? '' : ' only-d')}>
            {signedIn ? <>
              <div className="acct-card" style={S(CARD)}>{bar(120, 20, 8)}{box(66)}{box(66)}{box(66)}{box(44, 999)}</div>
              <div className="acct-card" style={S(CARD)}>{bar(100, 20, 8)}{box(44, 999)}</div>
            </> : <div className="acct-card" style={S(CARD)}>{bar(180, 20, 8)}{box(40, 10)}{box(40, 10)}{box(40, 10)}{box(40, 10)}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
