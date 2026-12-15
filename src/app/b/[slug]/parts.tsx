// Pieces the public salon page and a team member's sheet both show, so a review or a service looks the same in either place.
import Link from 'next/link';
import { duration } from '@/lib/display';
import { Avatar, BOOK_TAG } from '@/components/ui';
import { S } from '../../(dash)/calendar/pickers';

export type Review = { name: string; stars: number; text: string; reply: string; date: string };
export type Svc = { id: string; name: string; desc: string; cat: string; dur: number; price: string };

/** The booking page, optionally with a service and/or a team member already chosen. */
export const bookHref = (slug: string, service?: string, staff?: string) => {
  const q = [service && 'service=' + service, staff && 'staff=' + staff].filter(Boolean).join('&');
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
    <li style={S('display:flex;flex-direction:column;gap:10px;padding:16px;border:1px solid #E6E8EC;border-radius:18px;min-width:0')}>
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

/** One bookable service as its own rounded card: the name, then its length in grey, then the price on a line of its own, with a
 *  Book tag on the right (outlined on a phone, black on a computer). Kept light so a long menu reads at a glance.
 *  `href` is missing when online booking is off, and then there is no Book tag. `onPick` (preview pages only) makes the card a
 *  button instead of a link. A length of 0 means it isn't known, so it isn't shown. */
export function ServiceRow({ s, href, onPick, m }: { s: Svc; href?: string; onPick?: () => void; m: boolean }) {
  const card = 'display:flex;align-items:center;gap:14px;width:100%;box-sizing:border-box;padding:' + (m ? '16px' : '18px 20px') + ';border:1px solid #E6E8EC;border-radius:18px;background:#FFFFFF;text-decoration:none;color:#0E1116;text-align:left;font:inherit';
  const tag = m ? 'flex:0 0 auto;padding:7px 16px;border:1px solid #D5D9E0;border-radius:999px;background:#FFFFFF;color:#0E1116;font-size:14px;font-weight:500' : BOOK_TAG;
  const inner = (<>
    <span style={S('flex:1 1 auto;min-width:0;display:flex;flex-direction:column')}>
      <span style={S('font-size:15px;font-weight:500;line-height:1.35;overflow-wrap:anywhere')}>{s.name}</span>
      {s.dur > 0 && <span style={S('margin-top:3px;font-size:13.5px;color:#5E6673')}>{duration(s.dur)}</span>}
      {!!s.desc && <span style={S('margin-top:3px;font-size:13.5px;line-height:1.4;color:#5E6673;overflow-wrap:anywhere')}>{s.desc}</span>}
      <span style={S('margin-top:10px;font-size:15px;font-weight:600')}>{s.price}</span>
    </span>
    {(href || onPick) && <span aria-hidden="true" style={S(tag)}>Book</span>}
  </>);
  const label = s.name + (s.dur > 0 ? ', ' + duration(s.dur) : '') + ', ' + s.price + '. Book';
  if (onPick) return <li><button type="button" onClick={onPick} aria-label={label} className="s-card" style={S(card + ';cursor:pointer')}>{inner}</button></li>;
  return <li>{href ? <Link href={href} aria-label={label} className="s-card" style={S(card)}>{inner}</Link> : <div style={S(card)}>{inner}</div>}</li>;
}
