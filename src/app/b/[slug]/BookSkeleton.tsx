// What shows the moment a client taps a service or Book now, while the booking steps load: the same grey page, step bar, title and
// service cards in placeholder grey, sliding in from the right like the next screen of an app. The real steps then fade in on top.
import { S } from '../../(dash)/calendar/s';

const card = (h: number) => <div className="sk" style={S('height:' + h + 'px;border-radius:18px')} />;

export function BookSkeleton({ slide = true }: { slide?: boolean }) {
  const steps = <div style={S('display:flex;gap:6px')}>{[0, 1, 2, 3, 4].map((i) => <span key={i} style={S('flex:1 1 0;height:4px;border-radius:999px;background:' + (i === 0 ? '#0E1116' : '#E6E8EC'))} />)}</div>;
  return (
    <div aria-busy="true" aria-label="Loading booking" className={'cal-root' + (slide ? ' bk-push' : '')} style={S('min-height:100dvh;box-sizing:border-box;background:#F4F5F7')}>
      <div className="only-m" style={S('flex-direction:column;gap:14px;padding:20px 20px 40px')}>
        <div style={S('display:flex;align-items:center;justify-content:space-between;min-height:44px')}><div className="sk" style={S('width:84px;height:14px;border-radius:999px')} /><div style={S('width:44px;height:44px;border-radius:999px;border:1px solid #E6E8EC;background:#FFFFFF')} /></div>
        {steps}
        <div className="sk" style={S('width:70%;height:30px;border-radius:12px;margin-top:4px')} />
        <div className="sk" style={S('height:46px;border-radius:999px')} />
        <div style={S('display:flex;gap:8px')}>{[64, 84, 70].map((w, i) => <div key={i} className="sk" style={S('width:' + w + 'px;height:38px;border-radius:999px')} />)}</div>
        {card(104)}{card(104)}{card(104)}{card(104)}
      </div>
      <div className="only-d" style={S('max-width:1100px;margin:0 auto;box-sizing:border-box;padding:32px 32px 64px;flex-direction:column;gap:28px;display:flex')}>
        <div style={S('display:flex;align-items:center;gap:14px')}><div style={S('width:44px;height:44px;border-radius:999px;border:1px solid #E6E8EC;background:#FFFFFF')} /><div style={S('display:flex;flex-direction:column;gap:8px')}><div className="sk" style={S('width:180px;height:22px;border-radius:10px')} /><div className="sk" style={S('width:120px;height:14px;border-radius:999px')} /></div></div>
        {steps}
        <div style={S('display:flex;gap:24px;align-items:flex-start')}>
          <div style={S('flex:999 1 400px;display:flex;flex-direction:column;gap:14px')}><div className="sk" style={S('width:50%;height:34px;border-radius:12px')} /><div className="sk" style={S('height:48px;border-radius:999px')} />{card(112)}{card(112)}{card(112)}</div>
          <div style={S('flex:1 1 320px;max-width:380px;height:240px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px')} />
        </div>
      </div>
    </div>
  );
}
