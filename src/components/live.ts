// The signals LiveSync receives, for anything on screen that keeps its own copy of something (an open conversation).
import type { LiveSignal } from '@/lib/live';

const listeners = new Set<(s: LiveSignal) => void>();
export function onLive(f: (s: LiveSignal) => void) { listeners.add(f); return () => { listeners.delete(f); }; }
export function tellLive(s: LiveSignal) { listeners.forEach((f) => f(s)); }
