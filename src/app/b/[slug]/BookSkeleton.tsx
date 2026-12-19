'use client';
// What shows the moment a client taps a service or Book now, while the booking steps load. On a phone it is built from the very same
// step frame as the real first step (header, step bar, title, the pinned category row, the bottom bar), with grey
// placeholders where the services go, so when the real step replaces it nothing moves; it only fills in.
// Opened from the salon's page it already knows the menu, so it draws the real category row and service cards, with the picked one ticked
// and in view, through the same list and card the step uses: the step then lands on exactly the same picture.
import { useLayoutEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { MenuList } from './MenuList';
import { ExtrasBlock, SummaryBar, SvcPick, extrasFor, readPre, type Pre } from './book/pick';
import { BLACK } from '@/components/ui';
import { S } from '../../(dash)/calendar/s';
import { StepShell } from '../../(dash)/calendar/wizardUi';

const TITLES = ['Choose your services', 'Choose a team member', 'Pick a date and time', 'Your details', 'Check and confirm'];
const FONT = 'font-family:var(--font-geist-sans),system-ui,sans-serif;font-size:14px;line-height:1.4;color:#0E1116';
const noop = () => {};
/** A service card's height: 16px padding, the name, a line of description, the length and price, 16px padding. */
const card = (h = 106) => <div className="sk" style={S('flex:0 0 auto;height:' + h + 'px;border-radius:18px')} />;
const chips = (h: number, ws: number[]) => <div style={S('display:flex;gap:8px')}>{ws.map((w, i) => <div key={i} className="sk" style={S('flex:0 0 auto;width:' + w + 'px;height:' + h + 'px;border-radius:999px')} />)}</div>;

/** `query` stands in for the page's own address when the booking screen is drawn on the salon page as it slides in. */
export function BookSkeleton({ picked, query }: { slide?: boolean; picked?: boolean; query?: URLSearchParams }) {
  // A service tapped on the salon's page arrives already chosen, so the real step shows its running total above Continue: keep room for it.
  const sp = useParams<{ slug: string }>();
  const here = useSearchParams();
  const q = query ?? here;
  const [pre, setPre] = useState<Pre | null>(null);
  useLayoutEffect(() => { if (sp?.slug) setPre(readPre(String(sp.slug))); }, [sp?.slug]);
  const pickId = q?.get('service') ?? '';
  const pick = pre?.services.find((s) => s.id === pickId);
  const chosen = picked ?? !!q?.get('service');
  const openCat = q?.get('cat') ?? '';
  const startCat = pick?.cat || (pre?.cats.includes(openCat) ? openCat : '');
  const menu = (wide: boolean) => pre && <MenuList items={pre.services} cats={pre.cats} m={!wide} gutter={wide ? 0 : 20} top={wide ? 0 : 4} around={wide ? 19 : 26} open={pick ? [pick.id] : []}
    start={startCat ? { cat: startCat, id: pick?.id } : undefined} ghost
    render={(s) => s.id === pick?.id ? <SvcPick s={s} price={s.price} on wide={wide} pop={false} />
      // Still loading: a shimmer the exact size of the card that will land there (the card is laid out but hidden inside it).
      : <div aria-hidden="true" className="sk" style={S('border-radius:18px')}><div style={S('visibility:hidden')}><SvcPick s={s} price={s.price} on={false} wide={wide} pop={false} /></div></div>}
    after={(c) => { const mine = pick ? extrasFor(c, pre.cats, pre.services, pre.addons ?? [], [pick.id]) : []; return mine.length > 0 && <ExtrasBlock wide={wide}>{mine.map((s) => <SvcPick key={s.id} s={s} price={s.price} on={false} extra wide={wide} pop={false} />)}</ExtrasBlock>; }} />;
  const total = pick ? <SummaryBar open count={1} dur={pick.dur} cents={1} money={() => pick.price} /> : chosen && <div style={S('display:flex;justify-content:space-between;align-items:center;height:28px')}><div className="sk" style={S('width:118px;height:14px;border-radius:999px')} /><div className="sk" style={S('width:48px;height:22px;border-radius:8px')} /></div>;
  const steps = <div style={S('display:flex;gap:6px')}>{TITLES.map((t, i) => <span key={t} style={S('flex:1 1 0;height:4px;border-radius:999px;background:' + (i === 0 ? '#0E1116' : '#E6E8EC'))} />)}</div>;
  return (
    <div aria-busy="true" aria-label="Loading booking">
      {/* Phone: the real step frame, so the header, title, search, category row and bottom bar sit exactly where the real ones will. */}
      <div className="only-m cal-root" style={S(`height:100dvh;box-sizing:border-box;background:#F4F5F7;padding:20px 20px 40px;flex-direction:column;overflow:hidden;${FONT}`)}>
        <StepShell step={0} titles={TITLES} onBack={noop} onClose={noop} actions={[]} summary={total}
          bar={<button type="button" disabled={!chosen} aria-disabled tabIndex={-1} style={S(BLACK + ';width:100%;flex:0 0 auto;height:52px;cursor:default;pointer-events:none' + (chosen ? '' : ';background:#E6E8EC;color:#8A93A0'))}>Continue</button>}>
          {pre ? <div style={S('display:flex;flex-direction:column;gap:22px')}>{menu(false)}</div> : <div style={S('display:flex;flex-direction:column;gap:18px;flex:0 0 auto')}>
            <div style={S('display:flex;flex-direction:column;gap:10px;margin:-12px -20px -4px;padding:12px 20px')}>
              {chips(38, [62, 86, 70, 150])}
            </div>
            <div style={S('display:flex;flex-direction:column;gap:10px')}>
              <div className="sk" style={S('width:64px;height:20px;margin:1px 0 3px;border-radius:8px')} />
              {card()}{card()}{card()}{card()}{card()}
            </div>
          </div>}
        </StepShell>
      </div>
      {/* Computer: the same header, step bar, title and "Your booking" card as the real page. */}
      <div className="only-d cal-root" style={S(`min-height:100dvh;background:#F4F5F7;${FONT}`)}>
        <div style={S('width:100%;max-width:1100px;margin:0 auto;box-sizing:border-box;padding:32px 32px 64px;display:flex;flex-direction:column;gap:28px')}>
          <header style={S('display:flex;align-items:center;justify-content:space-between;gap:16px')}>
            <div style={S('display:flex;align-items:center;gap:14px')}>
              <div style={S('flex:0 0 44px;width:44px;height:44px;box-sizing:border-box;border-radius:999px;border:1px solid #E6E8EC;background:#FFFFFF')} />
              <div style={S('display:flex;flex-direction:column;gap:7px')}><div className="sk" style={S('width:180px;height:24px;border-radius:10px')} /><div className="sk" style={S('width:120px;height:16px;border-radius:999px')} /></div>
            </div>
            <div className="sk" style={S('width:104px;height:34px;border-radius:999px')} />
          </header>
          <nav style={S('display:flex;flex-direction:column;gap:10px')}>{steps}<div style={S('font-size:13px;color:#5E6673')}>Step 1 of 5</div></nav>
          <div style={S('display:flex;flex-wrap:wrap;align-items:flex-start;gap:24px')}>
            <div style={S('flex:999 1 400px;min-width:0;display:flex;flex-direction:column;gap:20px')}>
              <h1 style={S('margin:0;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-0.03em')}>Choose your services</h1>
              {pre ? <div style={S('display:flex;flex-direction:column;gap:28px')}>{menu(true)}</div> : <div style={S('display:flex;flex-direction:column;gap:22px')}>
                <div style={S('display:flex;flex-direction:column;gap:10px;margin:-12px 0 -15px;padding:12px 0')}>{chips(38, [62, 86, 70, 150])}</div>
                <div style={S('display:flex;flex-direction:column;gap:10px')}><div className="sk" style={S('width:70px;height:22px;margin:1px 0 3px;border-radius:8px')} />{card(112)}{card(112)}{card(112)}{card(112)}</div>
              </div>}
            </div>
            <div style={S('flex:1 1 320px;max-width:380px;min-width:0;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:18px')}>
              <div style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em')}>Your booking</div>
              <div className="sk" style={S('height:44px;border-radius:12px')} />
              <div className="sk" style={S('height:30px;border-radius:12px')} />
              <div style={S(BLACK + ';flex:0 0 auto;width:100%;background:#E6E8EC;color:#8A93A0')}>Continue</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
