// Pieces the public salon page and a team member's sheet both show, so a review or a service looks the same in either place.
import Link from 'next/link';
import { duration } from '@/lib/display';
import { Avatar } from '@/components/ui';
import { TONE } from '@/lib/tones';
import { S } from '../../(dash)/calendar/pickers';

export type Review = { name: string; stars: number; text: string; reply: string; date: string };
export type Svc = { id: string; name: string; desc: string; cat: string; dur: number; price: string };

/** The booking page, optionally with a service and/or a team member already chosen, or a category already open. */
export const bookHref = (slug: string, service?: string, staff?: string, cat?: string) => {
  const q = [service && 'service=' + service, staff && 'staff=' + staff, cat && 'cat=' + encodeURIComponent(cat)].filter(Boolean).join('&');
  return `/b/${slug}/book` + (q ? '?' + q : '');
};

export const STARS = '★★★★★';
export const H2 = 'margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em';
export const CARD = (pad: number, gap: number) => `box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:${pad}px;display:flex;flex-direction:column;gap:${gap}px`;

/** Gold stars, with the empty ones in grey. */
export function Stars({ n, size = 15, label }: { n: number; size?: number; label?: string }) {
  return <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={S('flex:0 0 auto;font-size:' + size + 'px;letter-spacing:1px')}><span style={S('color:#E8A317')}>{STARS.slice(0, n)}</span><span style={S('color:#D5D9E0')}>{STARS.slice(n)}</span></span>;
}

export function ReviewCard({ r, from }: { r: Review; from: string }) {
  return (
    <li style={S('display:flex;flex-direction:column;gap:10px;padding:16px;border:1px solid #E6E8EC;border-radius:18px;background:#FFFFFF;min-width:0')}>
      <div style={S('display:flex;align-items:center;gap:12px')}>
        <Avatar name={r.name.replace('.', '')} size="md" />
        <div style={S('flex:1 1 auto;min-width:0')}><div style={S('font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{r.name}</div><div style={S('font-size:12.5px;color:#5E6673')}>{r.date}</div></div>
        <Stars n={r.stars} label={r.stars + ' out of 5 stars'} />
      </div>
      {!!r.text && <p style={S('margin:0;font-size:15px;line-height:1.5;overflow-wrap:anywhere')}>{r.text}</p>}
      {!!r.reply && <div style={S('border-radius:14px;background:#F4F5F7;padding:10px 12px;font-size:14px;overflow-wrap:anywhere')}><div style={S('font-size:12.5px;font-weight:600;color:#5E6673;margin-bottom:2px')}>{'Reply from ' + from}</div>{r.reply}</div>}
    </li>
  );
}

/** One bookable service as its own rounded card: the name, then a line with its length in grey on the left and the price on the
 *  far right. The whole card is the tap target (no Book button), so a long menu reads at a glance.
 *  `href` is missing when online booking is off. `onPick` (preview pages only) makes the card a button instead of a link.
 *  A length of 0 means it isn't known, so it isn't shown and the price still sits on the right. */
export function ServiceCard({ s, href, onPick, m }: { s: Svc; href?: string; onPick?: () => void; m: boolean }) {
  const card = 'display:flex;flex-direction:column;width:100%;box-sizing:border-box;padding:' + (m ? '16px' : '18px 20px') + ';border:1px solid #E6E8EC;border-radius:18px;background:#FFFFFF;text-decoration:none;color:#0E1116;text-align:left;font:inherit';
  const inner = (<>
    <span style={S('font-size:15px;font-weight:500;line-height:1.35;overflow-wrap:anywhere')}>{s.name}</span>
    {!!s.desc && <span style={S('margin-top:3px;font-size:13.5px;line-height:1.4;color:#5E6673;overflow-wrap:anywhere')}>{s.desc}</span>}
    <span style={S('margin-top:8px;display:flex;align-items:baseline;justify-content:space-between;gap:12px')}>
      <span style={S('font-size:13.5px;color:#5E6673')}>{s.dur > 0 ? duration(s.dur) : ''}</span>
      <span style={S('flex:0 0 auto;font-size:15px;font-weight:600;text-align:right')}>{s.price}</span>
    </span>
  </>);
  const label = s.name + (s.dur > 0 ? ', ' + duration(s.dur) : '') + ', ' + s.price + '. Book';
  if (onPick) return <button type="button" onClick={onPick} aria-label={label} className="s-card" style={S(card + ';cursor:pointer')}>{inner}</button>;
  return href ? <Link href={href} aria-label={label} className="s-card" style={S(card)}>{inner}</Link> : <div style={S(card)}>{inner}</div>;
}

/** The same card as a list item. */
export function ServiceRow(p: { s: Svc; href?: string; onPick?: () => void; m: boolean }) {
  return <li style={S('flex:0 0 auto')}><ServiceCard {...p} /></li>;
}

/** The suburb or town from an address ("12 Victoria Street, Hamilton Central" gives "Hamilton Central"), shown under the salon's name. */
export const areaOf = (address: string) => {
  const parts = address.split(',').map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0] ?? '';
};

/**
 * The "Open now" / "Closed now" pill with a dot. `title` is the longer version for a hover or screen reader.
 * On computers it sits in a row with the account chip and Book now, so it is their height (44px); on phones it sits beside the salon's name.
 */
export function OpenPill({ open, title, m }: { open: boolean; title?: string; m?: boolean }) {
  const t = TONE[open ? 'green' : 'grey'];
  return <span title={title} style={S('flex:0 0 auto;display:inline-flex;align-items:center;gap:8px;height:' + (m ? 30 : 44) + 'px;box-sizing:border-box;padding:0 ' + (m ? 12 : 16) + 'px;border-radius:999px;font-size:' + (m ? 13 : 14) + 'px;font-weight:500;white-space:nowrap;background:' + t.bg + ';color:' + t.fg)}><span aria-hidden="true" style={S('width:7px;height:7px;border-radius:999px;background:currentColor')} />{open ? 'Open now' : 'Closed now'}</span>;
}
