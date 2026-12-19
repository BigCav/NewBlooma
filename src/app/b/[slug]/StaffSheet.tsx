'use client';
// A team member's profile on the public salon page: the same right-hand drawer on a computer and full-page sheet on a phone as every other detail page in the app.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { plural } from '@/lib/display';
import { firstName } from '@/lib/people';
import { Avatar, BAR, BLACK, PAGE, ScreenHeader } from '@/components/ui';
import { S } from '../../(dash)/calendar/pickers';
import { nextAvailable } from './book/actions';
import { ReviewCard, ServiceCard, Stars, bookHref, type Review, type Svc } from './parts';
import { MenuList } from './MenuList';
import { Tabs } from './Tabs';

export type Member = { id: string; name: string; role: string; photo: string | null; svc: string[]; rating: { avg: number; count: number }; reviews: Review[] };

export function StaffSheet({ t, slug, salon, services, bookable, drawer, onClose }: { t: Member; slug: string; salon: string; services: Svc[]; bookable: boolean; drawer: boolean; onClose: () => void }) {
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
  // Their services under the salon's own categories, in the salon's order.
  const cats = [...new Set(services.map((s) => s.cat))].filter((c) => mine.some((s) => s.cat === c));
  const first = firstName(t.name);
  const nextBox = canBook && (
    <div style={S('display:flex;align-items:center;justify-content:space-between;gap:12px;box-sizing:border-box;border-radius:18px;background:#FFFFFF;border:1px solid #E6E8EC;padding:14px 16px')}>
      <span style={S('color:#5E6673;font-size:13.5px')}>Next available</span>
      <span style={S('font-size:15px;font-weight:600;text-align:right')}>{next === undefined ? 'Checking…' : next ?? 'No online times right now'}</span>
    </div>
  );
  const body = tab === 'services' ? (
    <MenuList items={mine} cats={cats} m={m} gutter={20} top={16} render={(s) => <ServiceCard s={s} m={m} href={bookable ? bookHref(slug, s.id, t.id) : undefined} />} />
  ) : tab === 'reviews' ? (
    t.rating.count > 0 ? (
      <div style={S('display:flex;flex-direction:column;gap:12px')}>
        <div style={S('display:flex;align-items:center;gap:14px;box-sizing:border-box;padding:16px;border-radius:18px;background:#FFFFFF;border:1px solid #E6E8EC')}>
          <span style={S('font-size:34px;line-height:1;font-weight:600;letter-spacing:-0.03em')}>{t.rating.avg.toFixed(1)}</span>
          <span style={S('display:flex;flex-direction:column;gap:4px')}><Stars n={stars} size={16} label={t.rating.avg.toFixed(1) + ' out of 5 stars'} /><span style={S('font-size:13.5px;color:#5E6673')}>{plural(t.rating.count, 'review')}</span></span>
        </div>
        <ul style={S('margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px')}>
          {t.reviews.map((r, i) => <ReviewCard key={i} r={r} from={salon} />)}
        </ul>
      </div>
    ) : (
      <div style={S('box-sizing:border-box;padding:20px;border-radius:18px;background:#FFFFFF;border:1px solid #E6E8EC;color:#5E6673;font-size:14.5px;line-height:1.5')}>No reviews for {first} yet. Clients are asked for a review after their visit, and they show here.</div>
    )
  ) : (
    <div style={S('display:flex;flex-direction:column;gap:10px')}>
      {nextBox}
      <div style={S('display:flex;flex-direction:column;gap:2px;box-sizing:border-box;border-radius:18px;background:#FFFFFF;border:1px solid #E6E8EC;padding:4px 16px')}>
        <div style={S('display:flex;justify-content:space-between;gap:12px;padding:12px 0')}><span style={S('color:#5E6673')}>Role</span><span style={S('font-weight:500;text-align:right;overflow-wrap:anywhere')}>{t.role || 'Team member'}</span></div>
        <div style={S('display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid #EEF0F3')}><span style={S('color:#5E6673')}>Works at</span><span style={S('font-weight:500;text-align:right;overflow-wrap:anywhere')}>{salon}</span></div>
        {cats.length > 0 && <div style={S('display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid #EEF0F3')}><span style={S('color:#5E6673')}>Does</span><span style={S('font-weight:500;text-align:right;overflow-wrap:anywhere')}>{cats.join(', ')}</span></div>}
        <div style={S('display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid #EEF0F3')}><span style={S('color:#5E6673')}>Services</span><span style={S('font-weight:500;text-align:right')}>{mine.length}</span></div>
      </div>
    </div>
  );
  return (
    <div role="dialog" data-layer="right" aria-label={t.name + ', profile'} style={S(PAGE)}>
      <ScreenHeader title={t.name} sub={t.role} onBack={onClose} backLabel="Back" />
      <main className="page" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:16px 20px 24px;display:flex;flex-direction:column;gap:12px')}>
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
      {canBook && <div style={S(BAR)}><Link href={bookHref(slug, undefined, t.id)} style={S(BLACK + ';flex:0 0 auto')}>Book with {first}</Link></div>}
    </div>
  );
}
