'use client';
// Where Notice messages appear: a dark pill centred above the bottom of the screen (above the tab bar and action bars on a phone),
// over every sheet and the drawer, moving nothing and taking no taps (except news with somewhere to go, which is a link). Rendered once in the root layout, outside the page that fades.
// The wrapper is a permanent live region, so a screen reader announces each message as it arrives.
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { onToast, type Toast } from './toast';

const OUT_MS = 240; // a little over --t-base (0.2s), the length of the leaving animation

export function ToastHost() {
  const [shown, setShown] = useState<{ t: Toast; out: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => onToast((t) => {
    timers.current.forEach((x) => window.clearTimeout(x));
    setShown({ t, out: false });
    timers.current = [
      window.setTimeout(() => setShown((s) => (s && s.t.id === t.id ? { t, out: true } : s)), t.ms),
      window.setTimeout(() => setShown((s) => (s && s.t.id === t.id ? null : s)), t.ms + OUT_MS),
    ];
  }), []);
  useEffect(() => () => timers.current.forEach((x) => window.clearTimeout(x)), []);
  // A pill that wraps onto a second line gets a smaller corner radius so it does not bulge.
  const pill = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = pill.current; if (el) el.style.borderRadius = el.offsetHeight > 44 ? '20px' : '999px'; }, [shown?.t.id]);
  return (
    <div className="toast-host" role="status" aria-live="polite" aria-atomic="true">
      {shown && <div key={shown.t.id} ref={pill} className={'toast' + (shown.t.href ? ' toast-go' : '') + (shown.out ? ' toast-out' : '')}>
        {shown.t.href ? <Link href={shown.t.href} prefetch={false} onClick={() => setShown(null)}>{shown.t.text}<span className="toast-view">View</span></Link> : shown.t.text}
      </div>}
    </div>
  );
}
