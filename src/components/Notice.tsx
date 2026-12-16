'use client';
// A short message after something happened ("Saved", "Reply sent"). It does not sit in the page: it hands its text to the one ToastHost
// in the root layout, which floats it above everything for a few seconds, so nothing on the page moves. A red message is an error
// and stays right here next to what it belongs to until the problem is dealt with. `inline` keeps a green message in place too, for
// information that needs reading rather than glancing at (the pill disappears and cannot be tapped).
import { useEffect, useState, type ReactNode } from 'react';
import { S } from '@/app/(dash)/calendar/s';
import { TONE } from '@/lib/tones';
import { holdToast } from './toast';

const textOf = (c: ReactNode): string => (typeof c === 'string' || typeof c === 'number' ? String(c) : Array.isArray(c) && c.every((x) => typeof x === 'string' || typeof x === 'number') ? c.join('') : '');

export function Notice({ tone = 'green', children, onDone, ms = 4000, inline = false }: { tone?: 'green' | 'red' | 'blue'; children: ReactNode; onDone?: () => void; ms?: number; inline?: boolean }) {
  const [gone, setGone] = useState(false);
  const text = textOf(children);
  const floats = tone !== 'red' && !inline && text !== '';
  useEffect(() => {
    setGone(false);
    if (tone === 'red') return;
    const release = floats ? holdToast(text, ms) : undefined;
    const t = setTimeout(() => { setGone(true); onDone?.(); }, ms);
    return () => { clearTimeout(t); release?.(); };
  }, [text, tone, ms, floats]); // eslint-disable-line react-hooks/exhaustive-deps
  if (floats || gone) return null;
  return <p role={tone === 'red' ? 'alert' : 'status'} className="mo-toast" style={S(`margin:0;align-self:flex-start;display:inline-block;padding:6px 14px;border-radius:999px;font-size:13px;font-weight:500;background:${TONE[tone].bg};color:${TONE[tone].fg}`)}>{children}</p>;
}
