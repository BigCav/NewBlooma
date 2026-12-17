'use client';
// Keeps the admin up to date by itself. The database says "something changed" the moment it happens; the open page then loads its data again
// in place (nothing typed, opened or scrolled is lost) and anything new from a client is announced in the floating message.
// If the connection cannot be made, the page checks once a minute instead, and it always catches up when someone comes back to the tab.
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { loadNews } from '@/app/(dash)/live-actions';
import { affects, newsToast, type LiveSignal } from '@/lib/live';
import { tellLive } from './live';
import { postToast } from './toast';

const KINDS = ['bookings', 'inbox_items', 'waitlist_entries'];
/** How long a visited page is kept by the browser (next.config staleTimes), so a change in that time must not be missed when going back to it. */
const KEPT_MS = 35000;

export function LiveSync({ salonId }: { salonId: string }) {
  const router = useRouter(), path = usePathname();
  const here = useRef(path), go = useRef(router);
  go.current = router;
  const stale = useRef(new Set<string>()), staleAt = useRef(0), soon = useRef<() => void>(() => undefined);

  // Arriving on a page the browser had kept from before the change.
  useEffect(() => {
    if (here.current === path) return;
    here.current = path;
    if (Date.now() - staleAt.current > KEPT_MS) stale.current.clear(); else if (stale.current.size) soon.current();
  }, [path]);

  useEffect(() => {
    let off = false, joined = false, everJoined = false, hiddenAt = 0, last = 0;
    let timer: ReturnType<typeof setTimeout> | null = null, newsTimer: ReturnType<typeof setTimeout> | null = null, again: ReturnType<typeof setTimeout> | null = null;
    const fresh = new Set<string>(), born = Date.now();

    const refresh = () => {
      timer = null;
      if (off || document.hidden) return;
      if (![...stale.current].some((k) => affects(here.current, k))) return;
      // Not in the middle of a drag: the calendar would be redrawn under the pointer.
      if (document.documentElement.dataset.drag) { plan(500); return; }
      stale.current.clear(); last = Date.now(); go.current.refresh();
    };
    // Several changes close together (a booking and its inbox item) load the page once.
    const plan = (wait = 250) => { if (!timer) timer = setTimeout(refresh, Math.max(wait, last + 1500 - Date.now())); };
    soon.current = () => plan(0);
    const missed = () => { KINDS.forEach((k) => stale.current.add(k)); staleAt.current = Date.now(); plan(0); };

    const announce = () => {
      newsTimer = null;
      if (off || document.hidden || !fresh.size) return;
      const ids = [...fresh]; fresh.clear();
      loadNews(ids).then((l) => { const t = newsToast(l); if (t && !off) postToast(t.text, 8000, t.href); }).catch(() => undefined);
    };
    const signal = (s: LiveSignal) => {
      if (off || !s?.t) return;
      tellLive(s); stale.current.add(s.t); staleAt.current = Date.now(); plan();
      if (s.n) { fresh.add(s.n); newsTimer ??= setTimeout(announce, 400); }
    };

    const seen = () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (fresh.size) newsTimer ??= setTimeout(announce, 400);
      if (!joined || (hiddenAt && Date.now() - hiddenAt > 30000)) missed(); else if (stale.current.size) plan(0);
    };
    const restored = (e: PageTransitionEvent) => { if (e.persisted) missed(); };
    document.addEventListener('visibilitychange', seen); window.addEventListener('pageshow', restored);
    const fallback = setInterval(() => { if (!joined && !document.hidden) missed(); }, 60000);

    let token: { token: string | null; exp: number } = { token: null, exp: 0 };
    const getToken = async () => {
      if (token.token && token.exp * 1000 - Date.now() > 80000) return token.token;
      const r = await fetch('/api/live', { cache: 'no-store' });
      if (r.ok && !r.redirected) token = await r.json();
      return token.token;
    };
    let stop = () => undefined as void;
    (async () => {
      const { RealtimeClient } = await import('@supabase/realtime-js');
      if (off || !(await getToken().catch(() => null)) || off) return;
      const client = new RealtimeClient(process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/^http/, 'ws') + '/realtime/v1', { params: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! }, accessToken: getToken });
      stop = () => { client.removeAllChannels().catch(() => undefined); client.disconnect(); };
      const listen = async () => {
        await client.setAuth();
        if (off) return;
        const ch = client.channel('salon:' + salonId, { config: { private: true } });
        ch.on('broadcast', { event: 'change' }, (m) => signal(m.payload as LiveSignal)).subscribe((st) => {
          if (off) return;
          joined = st === 'SUBSCRIBED';
          // Anything that happened while the line was down.
          if (joined) { if (everJoined || Date.now() - born > 10000) missed(); everJoined = true; }
          // Closed by the other end (an access token that ran out while the computer slept): start again. Errors are retried by the client itself.
          if (st === 'CLOSED' && !again) again = setTimeout(() => { again = null; client.removeChannel(ch).catch(() => undefined).then(() => { if (!off) listen().catch(() => undefined); }); }, 4000);
        });
      };
      await listen();
    })().catch(() => undefined); // the once-a-minute check carries on

    return () => {
      off = true; stop(); clearInterval(fallback);
      for (const t of [timer, newsTimer, again]) if (t) clearTimeout(t);
      document.removeEventListener('visibilitychange', seen); window.removeEventListener('pageshow', restored);
    };
  }, [salonId]);
  return null;
}
