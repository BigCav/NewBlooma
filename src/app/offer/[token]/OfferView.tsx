'use client';
// A waitlist offer, on the same frame as the other customer pages.
import { useFormStatus } from 'react-dom';
import { S } from '../../(dash)/calendar/pickers';
import { DetailRows, ICONS } from '../../(dash)/calendar/wizardUi';
import { AcctFrame, HeadPill, SIDE_CARD } from '@/app/b/[slug]/account/Frame';
import type { SalonHead } from '@/lib/salon-head';
import { BLACK, dim } from '@/components/ui';

function Book() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} style={S(BLACK + ';flex:0 0 auto;width:100%' + dim(pending))}>{pending ? 'Booking…' : 'Book this time'}</button>;
}

export function OfferView({ head, accept, day, time, staff, service, until }: { head: SalonHead; accept: () => Promise<void>; day: string; time: string; staff: string; service: string; until: string }) {
  const button = <form action={accept} style={S('width:100%')}><Book /></form>;
  return (
    <AcctFrame slug={head.slug} salon={head.name} area={head.area} action={<HeadPill open={head.open} />} bar={button}>
      <div className="acct-cols">
        <div className="acct-main">
          <div>
            <h1 className="mg-h1" style={S('margin:0;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>A time just opened up</h1>
            <p style={S('margin:6px 0 0;color:#5E6673;font-size:15px;line-height:1.45')}>Offer held until {until}.</p>
          </div>
          <DetailRows go={() => {}} rows={[
            { icon: ICONS.day, text: day }, { icon: ICONS.time, text: time },
            ...(staff ? [{ icon: ICONS.person, text: staff }] : []),
            ...(service ? [{ icon: ICONS.scissors, text: service }] : []),
          ]} />
        </div>
        <aside className="acct-aside only-d" aria-label="Your offer" style={S('position:sticky;top:24px')}>
          <div style={S(SIDE_CARD)}>
            <h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Your offer</h2>
            {button}
          </div>
        </aside>
      </div>
    </AcctFrame>
  );
}
