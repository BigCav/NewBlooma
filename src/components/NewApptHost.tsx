'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { BottomSheet } from '@/components/BottomSheet';
import { CLOSE, RING } from '@/components/ui';
import { PageFlow, usePage } from '@/components/PageFlow';
import { S } from '@/app/(dash)/calendar/pickers';
import { loadNewAppt } from '@/app/(dash)/calendar/actions';
import type { NewApptData } from '@/app/(dash)/calendar/NewApptSheet';

const loadSheet = () => import('@/app/(dash)/calendar/NewApptSheet');

export const NEW_APPT_EVENT = 'aster:new-appt';
type Chosen = { id: string; name: string };
type SheetProps = { data: NewApptData; client?: Chosen | null; instant?: boolean; onClose: () => void; onCreated: (r: { id?: string; day: string }) => void };
/** Opens the new-appointment sheet over the current page, for an existing client when one is given (their profile's Book button). */
export const openNewAppt = (client?: Chosen) => window.dispatchEvent(new CustomEvent<Chosen | null>(NEW_APPT_EVENT, { detail: client && typeof client.id === 'string' ? { id: client.id, name: client.name } : null }));

const FRESH_MS = 5 * 60 * 1000;

/** Lives in the app layout so the + button can open the sheet on any page, without going to the calendar first. */
export function NewApptHost() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [data, setData] = useState<NewApptData | null>(null);
  const [who, setWho] = useState<Chosen | null>(null);
  // The data came after the placeholder was showing: the real sheet takes its place without sliding in again.
  const [late, setLate] = useState(false);
  // The sheet's own code is loaded by hand (not next/dynamic) so the placeholder can stay up until it is really there, with no blank moment in between.
  const [Sheet, setSheet] = useState<ComponentType<SheetProps> | null>(null);
  const sheetReady = useRef(false);
  const sheetLoad = useRef<Promise<void> | null>(null);
  const ensureSheet = () => (sheetLoad.current ??= loadSheet().then((m) => { sheetReady.current = true; setSheet(() => m.default as ComponentType<SheetProps>); }).catch(() => { sheetLoad.current = null; }));
  const cache = useRef<{ at: number; d: NewApptData } | null>(null);
  const fetching = useRef<Promise<NewApptData | null> | null>(null);
  const fetchData = () => {
    fetching.current ??= loadNewAppt().then((d) => { cache.current = { at: Date.now(), d }; return d; }).catch(() => null).finally(() => { fetching.current = null; });
    return fetching.current;
  };
  // Get the sheet's data and code ready in the background (phone and computer) so the + and Book buttons open it straight away.
  useEffect(() => {
    const t = setTimeout(() => { void ensureSheet(); void fetchData(); }, 800);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const open = (e: Event) => {
      setWho((e as CustomEvent<Chosen | null>).detail ?? null);
      setShow(true);
      void ensureSheet();
      const c = cache.current;
      if (c && Date.now() - c.at < FRESH_MS) { setLate(!sheetReady.current); setData(c.d); return; }
      setData(null);
      fetchData().then((d) => { if (d) { setLate(true); setData(d); } else setShow(false); });
    };
    window.addEventListener(NEW_APPT_EVENT, open);
    return () => window.removeEventListener(NEW_APPT_EVENT, open);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!show) return null;
  // While the data is on its way: the same drawer (computer) or sheet (phone) the wizard opens in, with placeholders shaped like its first step.
  if (!data || !Sheet) return (
    <div className="m-cal cal-root m-drawer" data-instant="" style={S("font-family:var(--font-geist-sans),system-ui,sans-serif;color:#0E1116;font-size:14px;line-height:1.4")}>
      <BottomSheet label="New appointment" onClose={() => setShow(false)} backdropLabel="Cancel" z={60} fixed>
        <PageFlow name="New appointment" card="This appointment"><Placeholder onClose={() => setShow(false)} /></PageFlow>
      </BottomSheet>
    </div>
  );
  return <Sheet data={data} client={who} instant={late} onClose={() => setShow(false)} onCreated={(r) => { setShow(false); cache.current = null; router.push(`/calendar?d=${r.day}${r.id ? '&b=' + r.id : ''}`); }} />;
}

/** The placeholder while the new-appointment data loads, shaped like its first step: the phone's sheet, or on a computer the full page
 *  with its side card, so the real step lands on the same picture. */
function Placeholder({ onClose }: { onClose: () => void }) {
  const pg = usePage();
  if (pg) return (
    <div className="ss-page" role="status" aria-label="Loading" style={S('width:100%;max-width:1100px;margin:0 auto;box-sizing:border-box;padding:32px 32px 64px;display:flex;flex-direction:column;gap:28px')}>
      <header style={S('display:flex;align-items:center;justify-content:space-between;gap:16px')}>
        <div style={S('display:flex;align-items:center;gap:14px')}><span className="sk" style={S('width:44px;height:44px;border-radius:999px')} /><span className="sk" style={S('width:200px;height:26px')} /></div>
        <button className="ghost" onClick={onClose} aria-label="Close" style={S(RING)}>{CLOSE}</button>
      </header>
      <div style={S('display:flex;flex-direction:column;gap:10px')}><span className="sk" style={S('height:4px;border-radius:999px')} /><span className="sk" style={S('width:80px;height:13px')} /></div>
      <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px')}>
        <div style={S('flex:999 1 400px;min-width:0;display:flex;flex-direction:column;gap:20px')}>
          <span className="sk" style={S('width:220px;height:33px')} />
          <div style={S('display:flex;flex-direction:column;gap:14px')}>{[0, 1, 2, 3].map((i) => <div key={i} className="sk" style={S('height:64px;border-radius:16px')} />)}</div>
        </div>
        <div style={S('flex:1 1 320px;max-width:380px;min-width:0;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:18px')}>
          <span className="sk" style={S('width:160px;height:22px')} /><span className="sk" style={S('height:48px')} /><span className="sk" style={S('height:52px;border-radius:999px')} />
        </div>
      </div>
    </div>
  );
  return (
    <div role="status" aria-label="Loading" style={S('display:flex;flex-direction:column;gap:14px')}>
          <div style={S('display:flex;align-items:center;justify-content:space-between;min-height:44px')}><span className="sk" style={S('width:90px;height:14px')} /><button onClick={onClose} aria-label="Close" style={S(RING)}>{CLOSE}</button></div>
          <div className="sk" style={S('height:4px;border-radius:999px')} />
          <div className="sk" style={S('height:30px;width:60%;margin-top:6px')} />
          {[0, 1, 2, 3].map((i) => <div key={i} className="sk" style={S('height:64px;border-radius:16px')} />)}
        </div>
  );
}
