// What shows the moment a client taps a service or Book now, while the booking steps load: the whole step drawn in placeholder grey
// (step label, close button, step bar, title, category chips and service cards), easing in from the right. Once it has been on screen long
// enough to read, the real step fades in over it (BookFlow keeps a copy on top and fades it off).
import { S } from '../../(dash)/calendar/s';

const card = (h: number) => <div className="sk" style={S('flex:0 0 auto;height:' + h + 'px;border-radius:18px')} />;
const chips = (ws: number[]) => <div style={S('display:flex;gap:8px')}>{ws.map((w, i) => <div key={i} className="sk" style={S('flex:0 0 auto;width:' + w + 'px;height:38px;border-radius:999px')} />)}</div>;
const ring = <div style={S('flex:0 0 44px;width:44px;height:44px;box-sizing:border-box;border-radius:999px;border:1px solid #E6E8EC;background:#FFFFFF')} />;

/** `slide` eases it in from the right; `delay` (ms) starts that part way through, for the copy that carries on from the one already showing.
 *  `steps` is how many steps the booking will have (six when the picked service has extras), so the step bar matches the real one.
 *  `panel` is the height of the computer's Your booking card for how the booking opens (see `panelFor`), so it doesn't jump.
 *  The other props are no longer used and are kept so older callers still build. */
export function BookSkeleton({ slide = true, delay = 0, steps: count = 5, panel = 262 }: { slide?: boolean; delay?: number; steps?: number; panel?: number; picked?: boolean; query?: URLSearchParams }) {
  const steps = <div style={S('display:flex;gap:6px')}>{Array.from({ length: count }, (_, i) => i).map((i) => <span key={i} style={S('flex:1 1 0;height:4px;border-radius:999px;background:' + (i === 0 ? '#0E1116' : '#E6E8EC'))} />)}</div>;
  return (
    <div aria-busy="true" aria-label="Loading booking" className={'cal-root' + (slide ? ' bk-push' : '')} style={S('min-height:100dvh;box-sizing:border-box;background:#F4F5F7' + (slide && delay ? ';animation-delay:-' + Math.round(delay) + 'ms' : ''))}>
      {/* Phone: laid out like the step frame, so each placeholder sits where its real part lands. */}
      <div className="only-m" style={S('flex-direction:column;padding:20px 20px 40px;box-sizing:border-box;height:100dvh;overflow:hidden')}>
        <div style={S('display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px')}><div className="sk" style={S('width:76px;height:13px;border-radius:999px')} />{ring}</div>
        <div style={S('margin-top:12px')}>{steps}</div>
        <div className="sk" style={S('margin-top:16px;width:72%;height:30px;border-radius:12px')} />
        <div style={S('margin-top:18px;display:flex;flex-direction:column;gap:14px')}>
          {chips([62, 86, 70, 150])}
          <div className="sk" style={S('width:64px;height:20px;border-radius:8px;margin-top:4px')} />
          <div style={S('display:flex;flex-direction:column;gap:10px')}>{card(106)}{card(106)}{card(106)}{card(106)}{card(106)}</div>
        </div>
      </div>
      {/* Computer: sized to the real step (measured from it): a 50px header, the step bar and its label, the title, chips, a category
          heading and cards on the left, and the "Your booking" card on the right, so nothing moves when the real step fades in. */}
      <div className="only-d" style={S('max-width:1100px;margin:0 auto;box-sizing:border-box;padding:32px 32px 64px;display:flex;flex-direction:column;gap:28px')}>
        <div style={S('display:flex;align-items:center;gap:14px;min-height:50px')}>{ring}<div style={S('display:flex;flex-direction:column;gap:8px')}><div className="sk" style={S('width:130px;height:22px;border-radius:10px')} /><div className="sk" style={S('width:100px;height:14px;border-radius:999px')} /></div></div>
        <div style={S('display:flex;flex-direction:column;gap:10px')}>{steps}<div style={S('height:18px;display:flex;align-items:center')}><div className="sk" style={S('width:70px;height:13px;border-radius:999px')} /></div></div>
        <div style={S('display:flex;gap:24px;align-items:flex-start')}>
          <div style={S('flex:999 1 400px;display:flex;flex-direction:column;gap:20px')}>
            <div className="sk" style={S('width:46%;height:34px;border-radius:12px')} />
            <div style={S('display:flex;flex-direction:column')}>
              {chips([60, 75, 66, 149])}
              <div style={S('margin-top:18px;height:28px;display:flex;align-items:center')}><div className="sk" style={S('width:64px;height:20px;border-radius:8px')} /></div>
              <div style={S('margin-top:11px;display:flex;flex-direction:column;gap:11px')}>{card(108)}{card(108)}{card(108)}{card(108)}{card(108)}</div>
            </div>
          </div>
          <div style={S('flex:1 1 320px;max-width:380px;height:' + panel + 'px;box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px')} />
        </div>
      </div>
    </div>
  );
}

/** Height of the computer's Your booking card as a booking opens: the empty card, one more row when a service was picked
 *  and one more when the team member was. */
export const panelFor = (service: boolean, staff: boolean) => (service ? 292 : 262) + (staff ? 40 : 0);
