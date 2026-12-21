'use client';
// A team member's profile on the public salon page: the same right-hand drawer on a computer and full-page sheet on a phone as every other detail page in the app.
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { plural } from '@/lib/display';
import { firstName } from '@/lib/people';
import { Avatar, BAR, BLACK, KV_ROW, PAGE, ScreenHeader } from '@/components/ui';
import { S } from '../../(dash)/calendar/pickers';
import { nextAvailable } from './book/actions';
import { CARD, ReviewCard, ServiceCard, Stars, bookHref, type Review, type Svc } from './parts';
import { MenuList } from './MenuList';
import { Tabs } from './Tabs';
import { keep, kept } from './returning';

export type Member = { id: string; name: string; role: string; photo: string | null; bio: string; svc: string[]; rating: { avg: number; count: number }; reviews: Review[] };

export function StaffSheet({ t, slug, salon, services, order, bookable, drawer, restore, onClose }: { t: Member; slug: string; salon: string; services: Svc[]; order?: string[]; bookable: boolean; drawer: boolean; restore?: boolean; onClose: () => void }) {
  /** Put back open on the way back from booking: it is already there, so it never slides in, not even when the return's own animation ends. */
  const [still] = useState(() => !!restore);
  const mine = services.filter((s) => t.svc.includes(s.id));
  const canBook = bookable && mine.length > 0;
  const [next, setNext] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    if (!canBook) { setNext(null); return; }
    setNext(undefined);
    nextAvailable(slug, [], t.id).then((l) => { if (live) setNext(l); }).catch(() => { if (live) setNext(null); });
    return () => { live = false; };
  }, [slug, t.id, canBook]);
  const stars = Math.round(t.rating.avg);
  const m = !drawer;
  const [tab, setTab] = useState<'services' | 'reviews' | 'about'>('services');
  const [moved, setMoved] = useState(false);
  // Reopened on the way back from booking: the same tab, scrolled to the same place.
  const main = useRef<HTMLElement>(null);
  // The name in the top bar only fades in once their own name has scrolled away, so it is never shown twice.
  const [stuck, setStuck] = useState(false);
  const [scrollBack, setScrollBack] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (!restore) return;
    const k = kept('bk-sheet-tab');
    if (k === 'services' || k === 'reviews' || k === 'about') setTab(k);
    setScrollBack(Number(kept('bk-sheet-scroll')) || 0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (scrollBack === null) return; main.current?.scrollTo(0, scrollBack); main.current?.dispatchEvent(new Event('scroll')); setScrollBack(null); }, [scrollBack]);
  useEffect(() => { keep('bk-sheet-tab', tab); }, [tab]);
  // Their services under the salon's own categories, in the salon's order.
  const cats = [...new Set([...(order ?? []), ...services.map((s) => s.cat)])].filter((c) => mine.some((s) => s.cat === c));
  const first = firstName(t.name);
  const body = tab === 'services' ? (
    <MenuList items={mine} cats={cats} m={m} gutter={20} top={16} around={m ? 8 : 10} memo={{ slug, key: 'staff:' + t.id }} render={(s) => <ServiceCard s={s} m={m} href={bookable ? bookHref(slug, s.id, t.id) : undefined} />} />
  ) : tab === 'reviews' ? (
    t.rating.count > 0 ? (
      <div style={S('display:flex;flex-direction:column;gap:12px')}>
        <div style={S(CARD(20, 14) + ';flex-direction:row;align-items:center')}>
          <span style={S('font-size:34px;line-height:1;font-weight:600;letter-spacing:-0.03em')}>{t.rating.avg.toFixed(1)}</span>
          <span style={S('display:flex;flex-direction:column;gap:4px')}><Stars n={stars} size={16} label={t.rating.avg.toFixed(1) + ' out of 5 stars'} /><span style={S('font-size:13.5px;color:#5E6673')}>{plural(t.rating.count, 'review')}</span></span>
        </div>
        <ul style={S('margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px')}>
          {t.reviews.map((r, i) => <ReviewCard key={i} r={r} from={salon} />)}
        </ul>
      </div>
    ) : (
      <div style={S(CARD(20, 0) + ';color:#5E6673;font-size:15px;line-height:1.55')}>No reviews for {first} yet. Clients are asked for a review after their visit, and they show here.</div>
    )
  ) : (
    // Laid out like the salon's own About and opening hours: their words first, then the plain facts.
    <div style={S('display:flex;flex-direction:column;gap:12px')}>
      <section aria-label={'About ' + first} style={S(CARD(m ? 20 : 24, 12))}>
        <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>About {first}</h2>
        <p style={S('margin:0;color:#5E6673;font-size:15px;line-height:1.55;white-space:pre-line;overflow-wrap:anywhere')}>{t.bio || first + ' has not added an About yet. You can still see what they do and book a time with them here.'}</p>
      </section>
      <section aria-label="Details" style={S(CARD(m ? 20 : 24, 16))}>
        <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Details</h2>
        <dl style={S('margin:-8px 0 0;display:flex;flex-direction:column')}>
          {canBook && <div style={S(KV_ROW)}><dt style={S('color:#5E6673')}>Next available</dt><dd style={S('margin:0;text-align:right;font-weight:600')}>{next === undefined ? 'Checking…' : next ?? 'No online times right now'}</dd></div>}
          <div style={S(KV_ROW)}><dt style={S('color:#5E6673')}>Role</dt><dd style={S('margin:0;text-align:right;font-weight:500;overflow-wrap:anywhere')}>{t.role || 'Team member'}</dd></div>
          <div style={S(KV_ROW)}><dt style={S('color:#5E6673')}>Works at</dt><dd style={S('margin:0;text-align:right;font-weight:500;overflow-wrap:anywhere')}>{salon}</dd></div>
          {cats.length > 0 && <div style={S(KV_ROW)}><dt style={S('color:#5E6673')}>Does</dt><dd style={S('margin:0;text-align:right;font-weight:500;overflow-wrap:anywhere')}>{cats.join(', ')}</dd></div>}
        </dl>
      </section>
    </div>
  );
  return (
    <div role="dialog" data-layer="right" className={still ? 'layer-still' : undefined} aria-label={t.name + ', profile'} style={S(PAGE)}>
      <ScreenHeader onBack={onClose} backLabel="Back" style={'transition:border-color var(--t-base) var(--ease)' + (stuck ? '' : ';border-bottom-color:transparent')}
        title={<span aria-hidden={!stuck} style={S('display:block;transition:opacity var(--t-base) var(--ease);opacity:' + (stuck ? 1 : 0))}>{t.name}</span>}
        sub={<span aria-hidden={!stuck} style={S('display:block;transition:opacity var(--t-base) var(--ease);opacity:' + (stuck ? 1 : 0))}>{t.role}</span>} />
      <main ref={main} onScroll={(e) => setStuck(e.currentTarget.scrollTop > 64)} className="page" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:16px 20px 24px;display:flex;flex-direction:column;gap:16px')}>
        {/* Who they are, on the grey page like the salon's own name and area, with their rating when they have one. */}
        <section aria-label="About this team member" style={S('display:flex;align-items:center;gap:16px;flex:0 0 auto')}>
          <Avatar name={t.name} photo={t.photo} size="xxl" />
          <div style={S('min-width:0')}>
            <div style={S('font-size:22px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;overflow-wrap:anywhere')}>{t.name}</div>
            <div style={S('margin-top:4px;font-size:14px;color:#5E6673;overflow-wrap:anywhere')}>{t.role}</div>
            {t.rating.count > 0 && <div style={S('margin-top:6px;display:flex;align-items:center;gap:8px;font-size:13.5px;color:#5E6673')}><Stars n={stars} size={15} label={t.rating.avg.toFixed(1) + ' out of 5 stars'} /><span>{t.rating.avg.toFixed(1)} · {plural(t.rating.count, 'review')}</span></div>}
          </div>
        </section>
        <Tabs m={m} label={'Show ' + first + "'s services, reviews or details"} value={tab} onChange={(k) => { setMoved(true); setTab(k); }}
          tabs={[['services', 'Services'], ['reviews', t.rating.count ? 'Reviews (' + t.rating.count + ')' : 'Reviews'], ['about', 'About']] as const} />
        <div key={tab} className={moved ? 'tab-in' : undefined} style={S('display:flex;flex-direction:column;flex:0 0 auto')}>{body}</div>
      </main>
      {canBook && <div className="fe-b" style={S(BAR)}><Link href={bookHref(slug, undefined, t.id)} style={S(BLACK + ';flex:0 0 auto')}>Book with {first}</Link></div>}
    </div>
  );
}
