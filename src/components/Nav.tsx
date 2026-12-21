'use client';
import { Icon } from '@/components/ui';
import { GLYPH } from '@/components/icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { openNewMenu } from '@/components/NewMenu';
import { RailSearch } from '@/components/SearchBox';
import { signOut } from '@/app/auth-actions';

const ICON = GLYPH;

/**
 * THE list of places in the app and what they are called. The desktop rail, the phone tab bar and the More page all read their
 * names from here, so one place has one name everywhere. (`href` is empty for the salon's public page: it depends on the salon's slug, see `salonHref`.)
 */
export const NAV = {
  calendar: { href: '/calendar', label: 'Calendar' },
  inbox: { href: '/inbox', label: 'Inbox' },
  clients: { href: '/clients', label: 'Clients' },
  clientForms: { href: '/clients/forms', label: 'Client forms' },
  waitlist: { href: '/waitlist', label: 'Waitlist' },
  services: { href: '/services', label: 'Services' },
  catalogue: { href: '/services', label: 'Catalogue' },
  team: { href: '/team', label: 'Team' },
  payroll: { href: '/payroll', label: 'Payroll' },
  sales: { href: '/sales', label: 'Sales' },
  dailySummary: { href: '/sales/summary', label: 'Daily summary' },
  products: { href: '/products', label: 'Products' },
  packages: { href: '/packages', label: 'Packages' },
  gift: { href: '/gift-cards', label: 'Gift cards' },
  reviews: { href: '/reviews', label: 'Reviews' },
  marketing: { href: '/marketing', label: 'Marketing' },
  reports: { href: '/reports', label: 'Reports' },
  store: { href: '', label: 'Your salon page' },
  settings: { href: '/settings', label: 'Settings' },
  more: { href: '/more', label: 'More' },
} as const;
/** Where the salon's public page lives. */
export const salonHref = (slug: string) => `/b/${slug}`;

/** The desktop rail, top to bottom (the salon page and Settings sit at the bottom). */
/** Pages only the owner can open (they send anyone else back to the calendar), so the other roles are not shown a link to them. */
const OWNER_ONLY: ReadonlySet<string> = new Set(['reports', 'settings', 'marketing']);
/** Pages a stylist is not shown either: gift card codes are as good as cash. */
const NOT_STYLIST: ReadonlySet<string> = new Set(['gift', 'dailySummary']);
export const visibleTo = (id: string, role: string) => role === 'owner' || (!OWNER_ONLY.has(id) && !(role === 'stylist' && NOT_STYLIST.has(id)));
const RAIL = ['calendar', 'inbox', 'sales', 'clients', 'catalogue', 'team', 'reports'] as const;
/** The phone tab bar, left to right, with the + button between the second and third. */
const TABS = ['calendar', 'inbox', 'clients', 'more'] as const;
export type TabId = (typeof TABS)[number];

/* ---------- Unread inbox count, shared by the rail and the phone tab bar ---------- */
let unreadNow = 0;
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
/** Rendered once by the layout next to the rail: publishes the count so the phone tab bar can show it too. */
export function UnreadSync({ n }: { n: number }) {
  useEffect(() => { unreadNow = n; listeners.forEach((f) => f()); }, [n]);
  return null;
}
export const useUnread = () => useSyncExternalStore(subscribe, () => unreadNow, () => 0);
const badgeCss = (border: string): React.CSSProperties => ({ minWidth: 20, height: 20, padding: '0 5px', boxSizing: 'border-box', borderRadius: 999, background: '#5B3DF5', color: '#fff', fontSize: 11, fontWeight: 600, lineHeight: '16px', textAlign: 'center', border: '2px solid ' + border });
/** The purple unread count (for any list row that should show it, such as Inbox in the More page). Nothing when there is nothing unread. */
export function UnreadBadge({ border = '#FFFFFF' }: { border?: string }) {
  const n = useUnread();
  return n > 0 ? <span aria-hidden="true" style={badgeCss(border)}>{n > 9 ? '9+' : n}</span> : null;
}

/**
 * The groups of the desktop menu (and the sections of the phone More page): a rail item with a group opens a menu of its pages
 * instead of going straight to one. Each page is shown only to the roles that can open it.
 */
export const GROUPS: Record<string, { title: string; items: (keyof typeof NAV)[] }> = {
  sales: { title: 'Sales', items: ['sales', 'dailySummary', 'gift', 'packages'] },
  clients: { title: 'Clients', items: ['clients', 'clientForms', 'waitlist', 'reviews', 'marketing'] },
  catalogue: { title: 'Catalogue', items: ['services', 'products'] },
  team: { title: 'Team', items: ['team', 'payroll'] },
};
const MENU_LABEL: Partial<Record<keyof typeof NAV, string>> = { clients: 'All clients', team: 'Team members' };
const itemsOf = (id: string, role: string) => (GROUPS[id]?.items ?? []).filter((x) => visibleTo(x, role)).map((x) => ({ href: NAV[x].href, label: MENU_LABEL[x] ?? NAV[x].label }));
const hasMenu = (id: string, role: string) => itemsOf(id, role).length > 1;
/** Whether a page address is one of a rail item's pages. */
const isUnder = (p: string, href: string) => p === href || p.startsWith(href + '/');
const railOn = (id: (typeof RAIL)[number], p: string) => (GROUPS[id] ? GROUPS[id].items.some((x) => isUnder(p, NAV[x].href)) : isUnder(p, NAV[id].href));

/** The desktop menu is kept open. Set this to false to bring back the collapse button and the remembered choice. */
const RAIL_LOCKED_OPEN = true;

export function SideNav({ slug, unread, role }: { slug: string; unread: number; role: string }) {
  const p = usePathname();
  const router = useRouter();
  const here = RAIL.find((id) => railOn(id, p));
  const [open, setOpen] = useState<string | null>(here && hasMenu(here, role) ? here : null);
  const lastOpen = useRef<string | null>(open);
  if (open) lastOpen.current = open;
  // Going to a page that has no menu of its own closes the menu.
  useEffect(() => { if (!(here && hasMenu(here, role))) setOpen(null); }, [here, role]);
  // On a tablet the menu is folded to its icons and a group's list floats over the page (globals.css), so it starts closed,
  // closes once a page is picked, and closes on a tap anywhere else or Escape.
  const tablet = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width:1279px)');
    const f = () => { tablet.current = mq.matches; if (mq.matches) setOpen(null); };
    f(); mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  useEffect(() => { if (tablet.current) setOpen(null); }, [p]);
  useEffect(() => {
    if (!open || !tablet.current) return;
    const away = (e: PointerEvent) => { const t = e.target as Element | null; if (t && !t.closest('.rail,.subpanel')) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const [wideSaved, setWide] = useState(false);
  const wide = RAIL_LOCKED_OPEN || wideSaved;
  useEffect(() => { try { setWide(localStorage.getItem('aster_rail') === '1'); } catch { /* storage blocked */ } }, []);
  const toggle = () => RAIL_LOCKED_OPEN ? undefined : setWide((w) => { try { localStorage.setItem('aster_rail', w ? '0' : '1'); } catch { /* storage blocked */ } return !w; });
  // A group (Clients, Catalogue): on a computer it goes to the group's first page and shows its menu, so the menu beside the page always
  // belongs to the page you are on. Pressed again on its own page, it folds the menu away. On a tablet, where the menu floats over the page,
  // it opens the list to choose from.
  const press = (id: string, on: boolean, pressed: boolean) => {
    if (tablet.current || on) { setOpen(pressed ? null : id); return; }
    const first = itemsOf(id, role)[0];
    setOpen(id);
    if (first) router.push(first.href);
  };
  const item = (id: keyof typeof NAV, extra?: React.CSSProperties) => {
    const ext = id === 'store';
    const href = ext ? salonHref(slug) : NAV[id].href;
    const label = NAV[id].label;
    const on = !ext && ((RAIL as readonly string[]).includes(id) ? railOn(id as (typeof RAIL)[number], p) : isUnder(p, href));
    if (hasMenu(id, role)) {
      const pressed = open === id;
      return (
        <button key={id} type="button" className="rail-link" onClick={() => press(id, on, pressed)} aria-expanded={pressed} aria-controls="subpanel" aria-current={on ? 'page' : undefined} title={label}
          style={{ height: 44, borderRadius: 14, border: 0, font: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', background: on ? '#0E1116' : pressed ? '#F4F5F7' : 'transparent', color: on ? '#fff' : pressed ? '#0E1116' : '#5E6673', ...extra }}>
          {ICON[id]()}
          <span className="rail-label">{label}</span>
        </button>
      );
    }
    return (
      <Link key={id} href={href} className="rail-link" aria-label={id === 'inbox' && unread > 0 ? `${label}, ${unread} need attention` : label} title={label} aria-current={on ? 'page' : undefined} target={ext ? '_blank' : undefined}
        style={{ width: 44, height: 44, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', background: on ? '#0E1116' : 'transparent', color: on ? '#fff' : '#5E6673', ...extra }}>
        {ICON[id]()}
        <span className="rail-label">{label}</span>
        {id === 'inbox' && unread > 0 && <span aria-hidden="true" className="rail-badge" style={badgeCss('#FFFFFF')}>{unread > 9 ? '9+' : unread}</span>}
      </Link>
    );
  };
  const shown = open ?? lastOpen.current;
  const cur = shown ? [...itemsOf(shown, role)].sort((a, b) => b.href.length - a.href.length).find((x) => p === x.href || p.startsWith(x.href + '/'))?.href : undefined;
  return (<>
    <nav className={'rail' + (wide ? ' wide' : '')} aria-label="Main">
      <div className="rail-head">
      <button type="button" onClick={toggle} disabled={RAIL_LOCKED_OPEN} aria-expanded={RAIL_LOCKED_OPEN ? undefined : wide} aria-label={RAIL_LOCKED_OPEN ? 'Blooma' : wide ? 'Collapse menu' : 'Expand menu'} title={RAIL_LOCKED_OPEN ? undefined : wide ? 'Collapse menu' : 'Expand menu'} className="rail-logo" style={{ width: 40, height: 40, flex: '0 0 auto', border: 0, padding: 0, cursor: RAIL_LOCKED_OPEN ? 'default' : 'pointer', opacity: 1, borderRadius: 14, background: '#0E1116', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="7.5" /><path d="M8.5 13.5c1 1.6 2.2 2.3 3.5 2.3s2.5-.7 3.5-2.3" /></svg>
      </button>
      <span className="rail-name" aria-hidden="true">Blooma<span className="rail-suite">suite</span></span>
      </div>
      {/* The pages scroll if the window is too short for them; Your salon page, Settings and Sign out stay pinned at the bottom whatever the window height. */}
      <RailSearch />
      <div className="rail-main">{RAIL.filter((id) => visibleTo(id, role)).map((id) => item(id))}</div>
      <div className="rail-foot">
      {item('store')}
      {visibleTo('settings', role) && item('settings')}
      <form action={signOut} style={{ display: 'contents' }}>
        <button type="submit" className="rail-link" title="Sign out" style={{ height: 44, borderRadius: 14, border: 0, font: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', background: 'transparent', color: '#5E6673' }}>
          {ICON.signout()}
          <span className="rail-label">Sign out</span>
        </button>
      </form>
      </div>
    </nav>
    <div id="subpanel" className={'subpanel' + (open ? ' open' : '')}>
      <nav className="subpanel-in" aria-label={shown ? GROUPS[shown].title : undefined}>
        {shown && <>
          <h2 className="subpanel-title">{GROUPS[shown].title}</h2>
          {itemsOf(shown, role).map((x) => <Link key={x.href} href={x.href} className="subpanel-link" aria-current={cur === x.href ? 'page' : undefined}>{x.label}</Link>)}
        </>}
      </nav>
    </div>
  </>);
}

/** Which tab a page belongs to: the three main places, and everything else lives under More. */
const tabOf = (p: string): TabId => (p.startsWith('/calendar') ? 'calendar' : p.startsWith('/inbox') ? 'inbox' : p.startsWith('/clients') ? 'clients' : 'more');

const GRID = { boxSizing: 'border-box', display: 'grid', gridTemplateColumns: 'repeat(5,minmax(0,1fr))', alignItems: 'center', justifyItems: 'center', padding: '10px 8px 22px', background: '#FFFFFF', borderTop: '1px solid #E6E8EC' } as const;

/**
 * THE phone tab bar: Calendar, Inbox, +, Clients, More. The layout shows it fixed to the bottom (class tabs-bar, hidden by the stylesheet
 * on pages that draw their own); every phone page draws the same bar in place through `inPage` (see MobileTabs in Chrome).
 * The unread count shows on the Inbox tab.
 */
export function PhoneTabs({ active, inPage = false, onNew }: { active?: TabId; inPage?: boolean; onNew?: () => void }) {
  const p = usePathname();
  const unread = useUnread();
  const now = active ?? tabOf(p);
  const tab = (id: TabId) => {
    const on = now === id;
    const badge = id === 'inbox' && unread > 0;
    return (
      <Link key={id} href={NAV[id].href} aria-current={on ? 'page' : undefined} aria-label={badge ? `${NAV[id].label}, ${unread} unread` : undefined}
        style={{ width: '100%', minHeight: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, textDecoration: 'none', fontSize: 12, fontWeight: on ? 600 : 500, color: on ? '#0E1116' : '#5E6673' }}>
        <span style={{ position: 'relative', display: 'flex' }}>
          {ICON[id](22, 1.8)}
          {badge && <span aria-hidden="true" style={{ ...badgeCss('#FFFFFF'), position: 'absolute', top: -8, left: 12 }}>{unread > 9 ? '9+' : unread}</span>}
        </span>
        {NAV[id].label}
      </Link>
    );
  };
  return (
    <nav className={inPage ? 'fe-b' : 'tabs-bar fe-b'} aria-label="Main" style={inPage ? { ...GRID, fontFamily: "var(--font-geist-sans),system-ui,sans-serif" } : undefined}>
      {tab('calendar')}
      {tab('inbox')}
      <button type="button" onClick={() => openNewMenu(onNew)} aria-label="Create new" aria-haspopup="dialog" style={{ width: 48, height: 48, padding: 0, border: 0, cursor: 'pointer', borderRadius: 999, background: '#0E1116', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="plus" size={22} color="#fff" decorative />
      </button>
      {tab('clients')}
      {tab('more')}
    </nav>
  );
}

/** The bar the layout fixes to the bottom of the screen on a phone. */
export function TabBar() {
  return <PhoneTabs />;
}
