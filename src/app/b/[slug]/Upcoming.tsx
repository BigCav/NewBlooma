'use client';
// Upcoming appointments, the same card on the salon page (this salon's only) and the client's account (every salon on Blooma).
// One white card across the full width, with a row of grey appointment cards that scrolls sideways when there are more than fit.
import Link from 'next/link';
import { S } from '@/app/(dash)/calendar/pickers';
import { BLACK, Chip } from '@/components/ui';
import type { BookingRow } from './account/AccountView';
import { ACCT_CARD } from './account/parts';

const pill = (css: string, extra = ''): React.CSSProperties => ({ ...S(css + extra), flex: '0 0 auto', height: 44, padding: '0 22px', gap: 10 });

/**
 * `here` is the salon whose page this is: a visit at another salon (only on the account page) names that salon on its card.
 * `empty` is what shows when nothing is booked; leave it out to show no card at all then (the salon page).
 */
export function UpcomingCard({ rows, here, empty, title = 'Upcoming appointments' }: { rows: BookingRow[]; here: string; empty?: React.ReactNode; title?: string }) {
  if (!rows.length && !empty) return null;
  return (
    <section aria-label={title} className="acct-card" style={S(ACCT_CARD + ';flex:0 0 auto;min-width:0')}>
      <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{title}</h2>
      {rows.length ? (
        <ul className="hscroll acct-bleed" style={S('margin-top:0;margin-bottom:0;padding-top:0;padding-bottom:4px;list-style:none;display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x proximity')}>
          {rows.map((u) => (
            <li key={u.id} style={S('flex:0 0 min(320px, 84%);min-width:0;scroll-snap-align:start;box-sizing:border-box;border-radius:20px;background:#F4F5F7;padding:18px;display:flex;flex-direction:column;justify-content:space-between;gap:14px')}>
              <span style={S('min-width:0')}>
                {!!u.salon && u.slug !== here && <span style={S('display:block;margin-bottom:4px;color:#5E6673;font-size:13px;font-weight:500;overflow-wrap:anywhere')}>{u.salon}</span>}
                <span style={S('display:block;font-size:17px;font-weight:600;letter-spacing:-0.01em')}>{u.when}</span>
                <span style={S('display:block;margin-top:4px;font-size:14.5px;overflow-wrap:anywhere')}>{u.what}{u.who ? ` with ${u.who}` : ''}</span>
                <span style={S('display:block;margin-top:2px;color:#5E6673;font-size:13px')}>{u.meta}, pay at the salon{u.status === 'pending' ? ', awaiting confirmation' : ''}</span>
              </span>
              {u.manage
                ? <Link href={u.manage} aria-label={`Change or cancel ${u.what} on ${u.when}`} style={{ ...pill(BLACK), width: '100%', padding: '0 20px' }}>Change or cancel</Link>
                : <span style={S('align-self:flex-start')}><Chip tone={u.statusTone}>{u.statusLabel}</Chip></span>}
            </li>
          ))}
        </ul>
      ) : empty}
    </section>
  );
}
