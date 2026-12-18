'use client';
import { CHEV, OUTLINE, ROW_LIST } from '@/components/ui';
import { MoreSearch } from '@/components/SearchBox';
import { GROUPS, NAV, salonHref, visibleTo } from '@/components/Nav';
import Link from 'next/link';
import { MobileHeader, MobileTabs } from '@/components/Chrome';
import { S } from '../calendar/pickers';

// Converted 1:1 from MobileMore.dc.html: same rows, icons and styles; the booking row points at the salon's real public page.
// Names and addresses come from the navigation list, so a place has one name everywhere.
const ICONS: Partial<Record<keyof typeof NAV, React.ReactNode>> = {
  sales: <><rect x="3.5" y="6" width="17" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/><path d="M7 9.5v.01M17 14.5v.01"/></>,
  dailySummary: <><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></>,
  gift: <><rect x="4" y="9" width="16" height="11" rx="2"/><path d="M12 9v11M4 13h16M12 9c-1.5-3-5-3-5-.5S10.5 9 12 9zm0 0c1.5-3 5-3 5-.5S13.5 9 12 9z"/></>,
  packages: <><path d="M12 3.5 3.5 8 12 12.5 20.5 8z"/><path d="M3.5 12 12 16.5 20.5 12M3.5 16 12 20.5 20.5 16"/></>,
  clientForms: <><rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 9h6M9 13h6M9 17h3"/></>,
  waitlist: <><path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="8.5"/></>,
  reviews: <><path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/></>,
  marketing: <><path d="M4 10.5v3a1 1 0 0 0 1 1h2.5L15 18.5v-13L7.5 9.5H5a1 1 0 0 0-1 1z"/><path d="M18 9.5a3.5 3.5 0 0 1 0 5"/></>,
  services: <><circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5 20 18M8 15.5 20 6"/></>,
  products: <><path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16z"/><path d="M3.5 8 12 12.5 20.5 8M12 12.5v8"/></>,
  team: <><rect x="4" y="3.5" width="16" height="17" rx="3"/><circle cx="12" cy="10" r="2.5"/><path d="M7.5 17c.6-2 2.4-3 4.5-3s3.9 1 4.5 3"/></>,
  payroll: <><circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.4 0-2.5.7-2.5 1.8 0 2.5 5 1.2 5 3.8 0 1.1-1.1 1.9-2.5 1.9-1.1 0-2.1-.5-2.6-1.4M12 6.5V8m0 8v1.5"/></>,
  reports: <><path d="M5 20v-7M12 20V5M19 20V10"/></>,
  store: <><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/></>,
  settings: <><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></>,
};
/** The same groups as the desktop menu, less the pages that have their own tab (Calendar, Inbox, Clients). */
const SECTIONS: [string, (keyof typeof NAV)[]][] = [
  [GROUPS.sales.title, GROUPS.sales.items],
  [GROUPS.clients.title, GROUPS.clients.items.filter((x) => x !== 'clients')],
  [GROUPS.catalogue.title, GROUPS.catalogue.items],
  [GROUPS.team.title, GROUPS.team.items],
  ['Your business', ['reports', 'store', 'settings']],
];

export function MoreView({ slug, role, signOut }: { slug: string; role: string; signOut: () => Promise<void> }) {
  const sections = SECTIONS.map(([title, ids]) => [title, ids.filter((id) => visibleTo(id, role))] as const).filter(([, ids]) => ids.length > 0);
  return (
    <div className="m-cal cal-root" style={S("display:flex;position:relative;width:100%;height:100dvh;box-sizing:border-box;flex-direction:column;overflow:hidden;background:#F4F5F7;color:#0E1116;font-family:var(--font-geist-sans),system-ui,sans-serif;font-size:14px;line-height:1.4")}>
      <MobileHeader title="More" subtitle="Everything else in one place" showSearch={false} />
      <main className="page" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:0 20px 20px;display:flex;flex-direction:column;gap:20px')}>
        <MoreSearch />
        {sections.map(([title, ids]) => (
          <section key={title} aria-label={title} style={S('display:flex;flex-direction:column;gap:8px')}>
            <h2 style={S('margin:0 0 0 4px;font-size:13px;font-weight:600;color:#5E6673')}>{title}</h2>
            <ul style={S(ROW_LIST)}>
              {ids.map((id, i) => {
                const booking = id === 'store';
                const { label } = NAV[id];
                return (
                  <li key={id}>
                    <Link href={booking ? salonHref(slug) : NAV[id].href} target={booking ? '_blank' : undefined} style={S('display:flex;align-items:center;gap:14px;min-height:64px;box-sizing:border-box;padding:10px 16px;' + (i < ids.length - 1 ? 'border-bottom:1px solid #EEF0F3;' : '') + 'text-decoration:none;color:#0E1116')}>
                      <span style={S('flex:0 0 40px;width:40px;height:40px;border-radius:12px;background:#EEF0F3;display:flex;align-items:center;justify-content:center')}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0E1116" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{ICONS[id]}</svg></span>
                      <span style={S('flex:1 1 auto;min-width:0;font-size:15px;font-weight:600')}>{label}</span>{CHEV}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <form action={signOut}><button className="ghost" style={S(OUTLINE + ';width:100%;flex:0 0 auto;color:#B42318')}>Sign out</button></form>
      </main>
      <MobileTabs active="more" />
    </div>
  );
}
