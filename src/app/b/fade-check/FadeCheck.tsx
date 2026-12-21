'use client';
// TEMPORARY sample screens for the fade check (see page.tsx).
import { S } from '@/app/(dash)/calendar/s';
import { BAR, BLACK, CARD, PAGE, PHONE_FRAME, ScreenHeader } from '@/components/ui';
import { BottomSheet } from '@/components/BottomSheet';
import { MobileHeader, MobileTabs } from '@/components/Chrome';
import { StepShell } from '@/app/(dash)/calendar/wizardUi';

const rows = (n: number) => Array.from({ length: n }, (_, i) => (
  <div key={i} style={S(CARD + ';padding:16px 18px;flex:0 0 auto')}><div style={S('font-weight:600;font-size:15px')}>Sample row {i + 1}</div><div style={S('color:#5E6673')}>Something to read on the row</div></div>
));

export function FadeCheck({ v }: { v: string }) {
  if (v === 'tabs') return (
    <div className="only-m m-cal cal-root" style={S(PHONE_FRAME + ';display:flex')}>
      <MobileHeader title="Sales" subtitle="Today" showSearch />
      <main className="page" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:0 20px 20px;display:flex;flex-direction:column;gap:14px')}>{rows(14)}</main>
      <MobileTabs active="more" />
    </div>
  );
  if (v === 'sheet') return (
    <div className="m-cal cal-root" style={S('position:relative;height:100dvh')}>
      <BottomSheet label="Visit" onClose={() => undefined} fixed>
        <h2 style={S('margin:0;font-size:24px')}>Visit details</h2>
        {rows(12)}
        <div className="fe-b" style={S('position:sticky;bottom:-40px;margin:auto -20px -40px;padding:14px 20px 28px;background:#FFFFFF;border-top:1px solid #EEF0F3;display:flex;flex-direction:column;gap:12px')}><button style={S(BLACK)}>Check out</button></div>
      </BottomSheet>
    </div>
  );
  if (v === 'wizard') return (
    <div className="m-cal cal-root" style={S('position:relative;height:100dvh')}>
      <BottomSheet label="New appointment" onClose={() => undefined} fixed>
        <StepShell step={1} titles={['Client', 'Services', 'Team', 'Time']} onBack={() => undefined} onClose={() => undefined} actions={[{ label: 'Continue', onClick: () => undefined }]}>{rows(12)}</StepShell>
      </BottomSheet>
    </div>
  );
  return (
    <div className="m-cal cal-root" style={S('position:relative;height:100dvh')}>
      <div style={S(PAGE)}>
        <ScreenHeader title="Edit service" sub="Hair" onBack={() => undefined} />
        <main className="page" style={S('flex:1 1 0;min-height:0;overflow-y:auto;padding:16px 20px 24px;display:flex;flex-direction:column;gap:12px')}>{rows(12)}</main>
        <div className="fe-b" style={S(BAR)}><button style={S(BLACK)}>Save changes</button></div>
      </div>
    </div>
  );
}
