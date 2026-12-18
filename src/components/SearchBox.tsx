'use client';
// Search everywhere: one box over any page that finds clients, appointments, services and sales. Opened from the menu, from More on a phone,
// or with Ctrl+K (Cmd+K on a Mac). The search boxes on the pages themselves still filter that page's own list.
import Link from 'next/link';
import { Fragment, useEffect, useRef, useState } from 'react';
import { S } from '@/app/(dash)/calendar/pickers';
import { searchAll } from '@/app/(dash)/search-actions';
import { MIN_CHARS, readQuery, type Group, type Hit } from '@/lib/find';
import { Avatar, BARE, CLOSE, RING_SM } from './ui';
import { LIVE } from './layers';

const EVENT = 'aster:search';
export const openSearch = () => window.dispatchEvent(new Event(EVENT));

/** Not while a panel is open: following a result would throw away what is typed in it (or leave a card payment). */
const busyPage = () => !!document.querySelector(`[data-pay-lock], ${LIVE} .sheet, ${LIVE}>[role="dialog"], [data-layer=fade]:not(.layer-out)`);

const GLYPH: Record<Exclude<Group['key'], 'clients'>, React.ReactNode> = {
  bookings: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  services: <><circle cx="6" cy="7" r="2.5" /><circle cx="6" cy="17" r="2.5" /><path d="M8 8.5 20 18M8 15.5 20 6" /></>,
  sales: <><rect x="3" y="6" width="18" height="12.5" rx="3" /><path d="M3 10.5h18M7 15h3" /></>,
};
const svg = (children: React.ReactNode, size = 20) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#5E6673" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
const CUT = 'display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';

export function SearchHost() {
  const [on, setOn] = useState(false);
  const back = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const open = () => { if (busyPage()) return; back.current = document.activeElement as HTMLElement | null; setOn(true); };
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!e.repeat) open(); } };
    window.addEventListener(EVENT, open); window.addEventListener('keydown', key);
    return () => { window.removeEventListener(EVENT, open); window.removeEventListener('keydown', key); };
  }, []);
  return on ? <SearchBox onClose={(stay) => { setOn(false); if (stay) back.current?.focus?.({ preventScroll: true }); }} /> : null;
}

/** onClose(true): closed without choosing anything, so the keyboard goes back to where it was. */
function SearchBox({ onClose }: { onClose: (stay: boolean) => void }) {
  const [q, setQ] = useState('');
  const [got, setGot] = useState<{ q: string; groups: Group[]; failed?: boolean } | null>(null);
  const [at, setAt] = useState(0);
  const list = useRef<HTMLDivElement>(null), seq = useRef(0), enter = useRef(false);
  // Makes every link different from the last, so opening the same thing twice opens it twice.
  const [stamp] = useState(() => Date.now().toString(36));
  const text = q.trim(), ready = !!readQuery(text), fresh = got?.q === text, shown = ready ? got : null;
  const hits: Hit[] = (shown?.groups ?? []).flatMap((g) => g.hits);

  const run = (want: string) => { const n = ++seq.current; searchAll(want).then((groups) => ({ q: want, groups }), () => ({ q: want, groups: [], failed: true })).then((r) => { if (n === seq.current) { setGot(r); setAt(0); } }); };
  useEffect(() => {
    if (!readQuery(text)) { seq.current++; setGot(null); return; }
    const t = setTimeout(() => run(text), 180);
    return () => clearTimeout(t);
  }, [text]);

  const choose = (i: number) => list.current?.querySelectorAll<HTMLElement>('[role=option]')[i]?.click();
  // Enter pressed before the answer came: it opens the first result of what was typed, never a result of something older.
  useEffect(() => { if (enter.current && fresh) { enter.current = false; choose(0); } }, [fresh, got]);
  useEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }, [at]);

  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(true); return; }
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) setAt((i) => (i + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length); }
    else if (e.key === 'Enter') { e.preventDefault(); if (!ready) return; if (fresh) choose(at); else enter.current = true; }
    else if (e.key === 'Tab') e.preventDefault(); // the box and its arrow keys are all there is to reach
  };

  let n = -1;
  const row = (g: Group, h: Hit) => {
    const i = ++n;
    return (
      <Link key={h.id} id={'find-' + i} role="option" aria-selected={i === at} tabIndex={-1} prefetch={false} href={h.href + (h.href.includes('?') ? '&' : '?') + 'o=' + stamp} onMouseMove={() => { if (at !== i) setAt(i); }}
        onClick={(e) => { if (!(e.ctrlKey || e.metaKey || e.shiftKey)) onClose(false); }} style={S('display:flex;align-items:center;gap:12px;min-height:56px;box-sizing:border-box;padding:8px 12px;border-radius:16px;text-decoration:none;color:#0E1116;background:' + (i === at ? '#F4F5F7' : 'transparent'))}>
        {g.key === 'clients' ? <Avatar name={h.title} size="sm" /> : <span style={S('flex:0 0 36px;width:36px;height:36px;border-radius:12px;background:#EEF0F3;display:flex;align-items:center;justify-content:center')}>{svg(GLYPH[g.key], 18)}</span>}
        <span style={S('flex:1 1 auto;min-width:0')}><span style={S(CUT + ';font-size:15px;font-weight:600')}>{h.title}</span><span style={S(CUT + ';font-size:13px;color:#5E6673')}>{h.sub}</span></span>
        {!!h.right && <span style={S('flex:0 0 auto;text-align:right')}><span style={S('display:block;font-size:13px;font-weight:500')}>{h.right}</span>{!!h.tag && <span style={S('display:block;font-size:13px;color:#5E6673')}>{h.tag}</span>}</span>}
      </Link>
    );
  };
  const say = (t: string) => <p style={S('margin:0;padding:28px 16px;text-align:center;color:#5E6673;font-size:14px;overflow-wrap:anywhere')}>{t}</p>;
  const status = !ready ? '' : !fresh ? 'Searching' : shown?.failed ? 'The search did not work. Check your connection and try again.' : hits.length ? `${hits.length} ${hits.length === 1 ? 'result' : 'results'}` : `Nothing matches "${text}".`;

  return (
    <div className="find-layer" data-layer="fade" onMouseDown={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(true); } }}>
      <div className="find-box" role="dialog" aria-modal="true" aria-label="Search" onKeyDown={key}>
        <div style={S('flex:0 0 auto;display:flex;align-items:center;gap:12px;padding:10px 10px 10px 18px;border-bottom:1px solid #E6E8EC')}>
          {svg(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>)}
          <input autoFocus type="text" inputMode="search" enterKeyHint="go" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={80} value={q} onChange={(e) => { enter.current = false; setQ(e.target.value); }} placeholder="Search clients, appointments, services, sales"
            role="combobox" aria-label="Search clients, appointments, services and sales" aria-expanded={hits.length > 0} aria-controls="find-list" aria-autocomplete="list" aria-activedescendant={hits.length ? 'find-' + at : undefined} style={{ ...BARE, height: 44 }} />
          <button type="button" data-close="" tabIndex={-1} onClick={() => onClose(true)} aria-label="Close search" style={S(RING_SM)}>{CLOSE}</button>
        </div>
        <span role="status" style={S('position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)')}>{status}</span>
        <div ref={list} id="find-list" className="find-list" role="listbox" aria-label="Results" aria-busy={ready && !fresh} style={S('flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:8px')}>
          {!ready ? say(text.length && text.length < MIN_CHARS ? 'Keep typing.' : 'Type a name, phone number, booking number or service.')
            : shown?.failed && fresh ? say(status)
            : !shown ? say('Searching')
            : !hits.length ? say(fresh ? status : 'Searching')
            : shown.groups.map((g) => (
              <Fragment key={g.key}>
                <div role="group" aria-label={g.label}>
                  <div aria-hidden="true" style={S('display:flex;justify-content:space-between;gap:12px;padding:12px 12px 6px;font-size:13px;font-weight:500;color:#5E6673')}><span>{g.label}</span>{g.more && <span>First {g.hits.length}. Keep typing to narrow it down.</span>}</div>
                  <div className="find-hits">{g.hits.map((h) => row(g, h))}</div>
                </div>
              </Fragment>
            ))}
        </div>
      </div>
    </div>
  );
}

const Glass = () => svg(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>);

/** The way in from the computer's menu. */
export function RailSearch() {
  const [mac, setMac] = useState(false);
  useEffect(() => { setMac(/mac/i.test(navigator.platform)); }, []);
  return (
    <button type="button" className="rail-link rail-find" onClick={openSearch} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K">
      <Glass /><span className="rail-label">Search</span><kbd className="rail-label" aria-hidden="true">{mac ? '⌘K' : 'Ctrl K'}</kbd>
    </button>
  );
}

/** The way in on a phone, at the top of More. */
export const MoreSearch = () => (
  <button type="button" onClick={openSearch} aria-haspopup="dialog" style={S('flex:0 0 auto;display:flex;align-items:center;gap:12px;width:100%;height:52px;box-sizing:border-box;padding:0 18px;border:1px solid #E6E8EC;border-radius:999px;background:#FFFFFF;color:#5E6673;font:inherit;font-size:15px;text-align:left;cursor:pointer')}>
    <Glass /><span style={S(CUT + ';min-width:0')}>Search clients, appointments, sales</span>
  </button>
);
