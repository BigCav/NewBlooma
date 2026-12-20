'use client';
// The segmented switch shared by the client's salon page (Services, Team, Portfolio), a team member's profile, and the salon admin
// (Day / Week, client and team profiles, Client forms): a grey track with a white pill that slides under the chosen option.
import { S } from '@/app/(dash)/calendar/pickers';

export function Tabs<K extends string>({ tabs, value, onChange, m, label, style = '', h }: {
  tabs: readonly (readonly [K, string])[]; value: K; onChange: (k: K) => void; m: boolean; label: string; style?: string;
  /** Height of each option, when it must sit beside smaller buttons (a toolbar). Defaults to 40 on a phone and 44 on a computer. */
  h?: number;
}) {
  const at = Math.max(0, tabs.findIndex(([k]) => k === value));
  const height = h ?? (m ? 40 : 44);
  return (
    <div role="tablist" aria-label={label} style={S('position:relative;display:flex;padding:4px;border-radius:999px;background:#E9EBEF;flex:0 0 auto;box-sizing:border-box' + style)}>
      <span aria-hidden="true" className="tab-pill" style={{ ...S('position:absolute;top:4px;bottom:4px;left:4px;border-radius:999px;background:#FFFFFF;box-shadow:0 1px 3px rgba(14,17,22,0.12)'), width: `calc((100% - 8px) / ${tabs.length})`, transform: `translateX(${at * 100}%)` }} />
      {tabs.map(([k, name]) => {
        const on = k === value;
        return <button key={k} type="button" role="tab" aria-selected={on} onClick={() => onChange(k)} style={S('position:relative;flex:1 1 0;min-width:0;height:' + height + 'px;border:0;border-radius:999px;font:inherit;font-size:' + (height < 40 ? 13.5 : 14.5) + 'px;white-space:nowrap;cursor:pointer;background:transparent;transition:color var(--t-base) var(--ease);font-weight:' + (on ? 600 : 500) + ';color:' + (on ? '#0E1116' : '#5E6673'))}>{name}</button>;
      })}
    </div>
  );
}
