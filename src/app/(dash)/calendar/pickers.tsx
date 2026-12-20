'use client';
import { useState } from 'react';
import type { CalService, CalStaff } from '@/lib/cal';
import { S } from './s';
import { Avatar, Icon, filterChipCss } from '@/components/ui';
import { dollars } from '@/lib/format';
import { duration } from '@/lib/display';
export { S };

/* ---- ServicePicker (ServicePicker.dc.html) ---- */
/** The extras that go with at least one of the chosen services. */
export const extrasFor = (services: CalService[], selected: string[]) => services.filter((x) => x.addon && (x.parents ?? []).some((pid) => selected.includes(pid)));

export function ServicePicker({ services, selected, onPick, onCat, initialCat, chipHeight = 44, note, lock, extras = true, onlyExtras = false }: {
  services: CalService[]; selected: string[]; onPick: (id: string) => void; onCat?: (c: string) => void; initialCat?: string; chipHeight?: number; note?: (s: CalService) => string; lock?: (s: CalService) => string; extras?: boolean;
  /** Only the extras, for a step of their own after the services, as in the client's booking steps. */
  onlyExtras?: boolean;
}) {
  // Add-ons are not listed with the main services. They appear under the list once a service they go with is chosen.
  const mains = services.filter((x) => !x.addon);
  const cats = Array.from(new Set(mains.map((x) => x.cat)));
  const extraList = extras || onlyExtras ? extrasFor(services, selected) : [];
  const first = mains.find((x) => x.id === selected[0]);
  const [cat, setCat] = useState(initialCat || first?.cat || cats[0] || '');
  const h = chipHeight;
  const chip = (on: boolean) => filterChipCss(on, h >= 44);
  return (
    <div style={S("display:flex;flex-direction:column;gap:10px;font-family:var(--font-geist-sans),system-ui,sans-serif;font-size:14px;line-height:1.4;color:#0E1116")}>
      {!onlyExtras && (<>
      <div role="group" aria-label="Service type" className="hscroll" style={S('display:flex;gap:8px;overflow-x:auto;flex:0 0 auto')}>
        {cats.map((c) => {
          const n = mains.filter((x) => x.cat === c && selected.includes(x.id)).length;
          return <button key={c} onClick={() => { setCat(c); onCat?.(c); }} aria-pressed={cat === c} style={S(chip(cat === c))}>{c + (n ? ' · ' + n : '')}</button>;
        })}
      </div>
      <div role="group" aria-label="Services" style={S('display:flex;flex-direction:column;gap:8px')}>
        {mains.filter((x) => x.cat === cat).map((x) => {
          const on = selected.includes(x.id);
          const why = !on ? (lock?.(x) ?? '') : '';
          const nt = why || (note?.(x) ?? '');
          return (
            <button key={x.id} onClick={() => { if (!why) onPick(x.id); }} aria-pressed={on} aria-disabled={!!why}
              style={S('width:100%;box-sizing:border-box;min-height:56px;padding:10px 16px;border-radius:16px;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;font:inherit;cursor:' + (why ? 'default' : 'pointer') + ';opacity:' + (why ? 0.55 : 1) + ';border:1px solid ' + (on ? '#0E1116' : '#E6E8EC') + ';background:' + (on ? '#0E1116' : '#FFFFFF') + ';color:' + (on ? '#FFFFFF' : '#0E1116') + ';--sub:' + (on ? '#C9CED6' : '#5E6673') + ';transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease),border-color var(--t-fast) var(--ease)')}>
              <span style={S('min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600')}>{x.name}</span><span style={S('display:block;font-size:13px;color:var(--sub,#5E6673)')}>{duration(x.dur) + (nt ? ', ' + nt : '')}</span></span>
              <span style={S('flex:0 0 auto;display:flex;align-items:center;gap:10px')}><span style={S('font-size:15px;font-weight:500')}>{dollars(x.priceCents)}</span>
                {on && <span aria-hidden="true" style={S('flex:0 0 22px;width:22px;height:22px;border-radius:999px;background:#FFFFFF;display:flex;align-items:center;justify-content:center')}><Icon name="tick" size={12} color="#0E1116" w={3} /></span>}
              </span>
            </button>
          );
        })}
      </div>
      </>)}
      {extraList.length > 0 && (
        <div role="group" aria-label="Extras" style={S('display:flex;flex-direction:column;gap:8px' + (onlyExtras ? '' : ';margin-top:6px'))}>
          {!onlyExtras && <span style={S('font-size:14px;font-weight:600')}>Add an extra</span>}
          {extraList.map((x) => {
            const on = selected.includes(x.id);
            return (
              <button key={x.id} onClick={() => onPick(x.id)} aria-pressed={on}
                style={S('width:100%;box-sizing:border-box;min-height:56px;padding:10px 16px;border-radius:16px;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;font:inherit;cursor:pointer;border:1px solid ' + (on ? '#0E1116' : '#E6E8EC') + ';background:' + (on ? '#0E1116' : '#FFFFFF') + ';color:' + (on ? '#FFFFFF' : '#0E1116') + ';--sub:' + (on ? '#C9CED6' : '#5E6673') + ';transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease),border-color var(--t-fast) var(--ease)')}>
                <span style={S('min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600')}>{x.name}</span><span style={S('display:block;font-size:13px;color:var(--sub,#5E6673)')}>{'+' + duration(x.dur)}</span></span>
                <span style={S('flex:0 0 auto;display:flex;align-items:center;gap:10px')}><span style={S('font-size:15px;font-weight:500')}>{'+' + dollars(x.priceCents)}</span>
                  <span aria-hidden="true" style={S('flex:0 0 22px;width:22px;height:22px;border-radius:999px;display:flex;align-items:center;justify-content:center;' + (on ? 'background:#FFFFFF' : 'border:1px solid #D5D9E0'))}>{on ? <Icon name="tick" size={12} color="#0E1116" w={3} /> : <Icon name="plus" size={12} color="#0E1116" w={2.2} />}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---- TeamPicker (TeamPicker.dc.html) ---- */
export function TeamPicker({ team, selected, onPick, anyLabel, offers }: {
  team: CalStaff[]; selected: string; onPick: (id: string) => void; anyLabel?: string; offers?: (staffId: string) => boolean;
}) {
  const list: { id: string; name: string; role: string; photo?: string | null; isAny?: boolean }[] = [];
  if (anyLabel) list.push({ id: 'any', name: anyLabel, role: 'Whoever is free first', isAny: true });
  team.forEach((m) => list.push({ id: m.id, name: m.name, role: m.role || 'Team member', photo: m.photo }));
  const n = list.length;
  return (
    <div role="group" aria-label="Team member" style={S("display:flex;flex-direction:column;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:16px;overflow:hidden;font-family:var(--font-geist-sans),system-ui,sans-serif;font-size:14px;line-height:1.4;color:#0E1116")}>
      {list.map((m, i) => {
        const off = !m.isAny && !!offers && !offers(m.id);
        const on = selected === m.id && !off;
        const textColor = off ? '#8A93A0' : '#0E1116', subColor = off ? '#8A93A0' : '#5E6673';
        return (
          <button key={m.id} onClick={() => { if (off) return; onPick(!on || m.isAny ? m.id : ''); }} disabled={off} aria-pressed={on}
            style={S('display:flex;align-items:center;gap:14px;width:100%;box-sizing:border-box;min-height:60px;padding:10px 16px;border:0;' + (i < n - 1 ? 'border-bottom:1px solid #EEF0F3;' : '') + 'text-align:left;font:inherit;background:' + (on ? '#F4F5F7' : (off ? '#FAFAFB' : 'transparent')))}>
            <span style={off ? S('display:flex;opacity:.55') : S('display:flex')}>
              {m.isAny
                ? <Avatar name="" size="md" icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3A2BB5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6M18.5 14.8c1.6.8 2.6 2.4 3 5.2" /></svg>} />
                : <Avatar name={m.name} photo={m.photo} size="md" />}
            </span>
            <span style={{ ...S('flex:1 1 auto;min-width:0'), color: textColor }}>
              <span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{m.name}</span>
              <span style={{ ...S('display:block;font-size:13px'), color: subColor }}>{off ? 'Does not offer this service' : m.role}</span>
            </span>
            <span aria-hidden="true" style={S('flex:0 0 24px;width:24px;height:24px;border-radius:999px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;border:1.5px solid ' + (on ? '#0E1116' : (off ? '#E6E8EC' : '#D5D9E0')) + ';background:' + (on ? '#0E1116' : '#FFFFFF'))}>
              {on && <Icon name="tick" size={13} color="#FFFFFF" w={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
