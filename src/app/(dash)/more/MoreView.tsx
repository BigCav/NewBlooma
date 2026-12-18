'use client';
import { CHEV, OUTLINE, ROW_LIST, PHONE_FRAME } from '@/components/ui';
import { MoreSearch } from '@/components/SearchBox';
import { GROUPS, NAV, salonHref, visibleTo } from '@/components/Nav';
import { Glyph } from '@/components/icons';
import Link from 'next/link';
import { MobileHeader, MobileTabs } from '@/components/Chrome';
import { S } from '../calendar/pickers';

// Converted 1:1 from MobileMore.dc.html: same rows, icons and styles; the booking row points at the salon's real public page.
// Names and addresses come from the navigation list, so a place has one name everywhere.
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
    <div className="m-cal cal-root" style={S(PHONE_FRAME + ';display:flex')}>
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
                      <span style={S('flex:0 0 40px;width:40px;height:40px;border-radius:12px;background:#EEF0F3;display:flex;align-items:center;justify-content:center;color:#0E1116')}><Glyph name={id} /></span>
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
