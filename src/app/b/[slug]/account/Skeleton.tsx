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
/** One line of 15px text (22px tall), as a grey bar. */
const line = (w: string | number) => <div style={S('height:22px;display:flex;align-items:center')}>{bar(w, 14)}</div>;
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
        <div>
          <div className="acct-title sk" style={S('height:1.1em;width:' + (signedIn ? 230 : 120) + 'px;border-radius:12px')} />
          <div style={S('margin-top:6px')}>
            {line(signedIn ? 'min(260px,100%)' : 'min(470px,100%)')}
            {!signedIn && <div className="only-m">{line(70)}</div>}
          </div>
        </div>
        <div className="acct-cols">
          <div className="acct-main">
            {signedIn ? <>
              <div className="acct-card" style={S(CARD)}>{bar(220, 23, 8)}{box(158, 20)}</div>
              <div className="acct-card" style={S(CARD + ';gap:12px')}>{bar(110, 23, 8)}{box(62, 12)}{box(62, 12)}</div>
            </> : (
              <div className="acct-card" style={S(CARD + ';gap:12px')}>
                {box(65)}{box(65)}
                <div style={S('height:34px;display:flex;align-items:center;justify-content:flex-end')}>{bar(118, 14)}</div>
                {box(52, 999)}
                <div style={S('margin-top:4px')}>{box(67)}</div>
              </div>
            )}
          </div>
          <div className={'acct-aside' + (signedIn ? '' : ' only-d')}>
            {signedIn ? <>
              <div className="acct-card" style={S(CARD + ';gap:12px')}>
                <div style={S('margin-bottom:4px;display:flex;flex-direction:column;gap:8px')}>{bar(120, 20, 8)}{bar(190, 14)}</div>
                {box(65)}{box(65)}{box(65)}
                <div style={S('margin-top:4px')}>{box(52, 999)}</div>
              </div>
              <div className="acct-card" style={S(CARD + ';flex-direction:row;align-items:center;justify-content:space-between')}>
                <div style={S('display:flex;flex-direction:column;gap:8px')}>{bar(100, 20, 8)}{bar(170, 14)}</div>{bar(96, 44)}
              </div>
              {box(52, 999)}
            </> : (
              <div className="acct-card" style={S(CARD + ';gap:0')}>
                <div style={S('margin-bottom:12px')}>{bar(180, 23, 8)}</div>
                {[150, 180, 210, 190].map((w, i) => <div key={i} style={S('height:49px;box-sizing:border-box;border-top:1px solid #EEF0F3;display:flex;align-items:center;gap:12px')}>{bar(24, 24)}{bar(w, 14)}</div>)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
