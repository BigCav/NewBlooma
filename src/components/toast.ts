// The message the floating pill is showing. Notice posts here and ToastHost (in the root layout) listens: one message at a time, and a
// newer one replaces the older. Views often mount a phone and a desktop copy together, or unmount and remount a sub-page while their
// message is still set, so the same text is only shown again when nothing showing it was on screen a moment ago.
export type Toast = { id: number; text: string; ms: number; /** Where tapping it goes (news from a client). Without one it takes no taps. */ href?: string };

let next = 0;
const listeners = new Set<(t: Toast) => void>();
const mounted = new Map<string, number>(); // text -> how many Notices currently hold it
const justLeft = new Set<string>(); // texts that lost a Notice in this same moment (a remount, not a new message)
let sweeping = false;

export function onToast(f: (t: Toast) => void) { listeners.add(f); return () => { listeners.delete(f); }; }

let newsAt = 0;
/** Whether news from a client came up in the last few seconds. */
export const newsJustShown = () => Date.now() - newsAt < 4000;
/** Show a message that belongs to no Notice on the page. */
export function postToast(text: string, ms: number, href?: string) { if (href) newsAt = Date.now(); const t = { id: ++next, text, ms, href }; listeners.forEach((f) => f(t)); }

/** A Notice with this text appeared. Returns what to call when it goes away. */
export function holdToast(text: string, ms: number) {
  const seen = (mounted.get(text) ?? 0) > 0 || justLeft.has(text);
  mounted.set(text, (mounted.get(text) ?? 0) + 1);
  if (!seen) { const t = { id: ++next, text, ms }; listeners.forEach((f) => f(t)); }
  return () => {
    const n = (mounted.get(text) ?? 1) - 1;
    if (n > 0) mounted.set(text, n); else mounted.delete(text);
    // React unmounts and mounts in one commit; this window ends right after it, so only a real second message gets through later.
    justLeft.add(text);
    if (!sweeping) { sweeping = true; queueMicrotask(() => { justLeft.clear(); sweeping = false; }); }
  };
}
