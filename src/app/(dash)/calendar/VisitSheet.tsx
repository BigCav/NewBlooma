'use client';
// The details sheet for a visit, shared by the calendar (an appointment) and Sales (its sale): one layout, so they cannot drift apart.
import { BottomSheet } from '@/components/BottomSheet';
import type { ReactNode } from 'react';
import { S } from './s';
import { Avatar, Icon, RING, CLOSE, DOTS } from '@/components/ui';

export type VisitDetail = { label: string; value: string; icon: ReactNode; photo?: string | null; /** Opens more about it. */ onPick?: () => void };
export type VisitLine = { key: string; name: string; sub?: string; price: string };

const ROUND = 'flex:0 0 52px;width:52px;height:52px;border:1px solid #E6E8EC;border-radius:999px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer';

const Ico = ({ children }: { children: ReactNode }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5E6673" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={S('flex:0 0 auto')} aria-hidden="true">{children}</svg>;
export const ICON_TIME = <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>;
export const ICON_NOTE = <><path d="M6 3.5h8.5L19 8v11.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z" /><path d="M14 3.5V8h5M8.5 12.5h7M8.5 16h5" /></>;
export const ICON_WAIT = <><path d="M7 3.5h10M7 20.5h10M8 3.5v3.2c0 2.2 4 3.6 4 5.3s-4 3.1-4 5.3v3.2M16 3.5v3.2c0 2.2-4 3.6-4 5.3s4 3.1 4 5.3v3.2" /></>;
export const ICON_REPEAT = <><path d="M4 11.5V10a3.5 3.5 0 0 1 3.5-3.5H19M16 3.5l3 3-3 3M20 12.5V14a3.5 3.5 0 0 1-3.5 3.5H5M8 20.5l-3-3 3-3" /></>;
export const ICON_PERSON = <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.6-3.4 3.3-5 7-5s6.4 1.6 7 5" /></>;
export const ICON_CARD = <><rect x="3.5" y="6" width="17" height="12" rx="2.5" /><path d="M3.5 10.5h17" /></>;

/** The three dots that open the More actions sheet. */
export function MoreButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label="More actions" aria-haspopup="dialog" style={S(ROUND)}>
      {DOTS}
    </button>
  );
}

export const QA_ITEM = 'display:flex;align-items:center;width:100%;min-height:54px;box-sizing:border-box;padding:0;border:0;background:transparent;font:inherit;font-size:16px;text-align:left;text-decoration:none;color:#0E1116;cursor:pointer';
/** More actions: groups of items in a bottom sheet over the details. */
export function QuickActions({ onClose, children, title = 'More actions' }: { onClose: () => void; children: ReactNode; title?: string }) {
  return (
    <BottomSheet label="More actions" onClose={onClose} backdropLabel="Close more actions" z={6} gap={0} handleGap={12}>
        <div style={S('display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px')}><h2 style={S('margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{title}</h2><button onClick={onClose} aria-label="Close" style={S(RING)}>{CLOSE}</button></div>
        {children}
      </BottomSheet>
  );
}
export const QaGroup = ({ first, children }: { first?: boolean; children: ReactNode }) => <div style={S('display:flex;flex-direction:column;padding:4px 0;' + (first ? '' : 'border-top:1px solid #EEF0F3'))}>{children}</div>;

export function VisitSheet(p: {
  onClose: () => void; title: string;
  /** The status chip (a button on the calendar, where it can be changed). */
  status: ReactNode;
  /** Small tags under the title, for example what was paid. */
  tags?: ReactNode;
  /** The client: their name (the circle shows their initials) and, when they have one, their photo. */
  name: string; photo?: string | null; sub: string; clientAction?: ReactNode;
  /** A notice about the visit, shown under the client. */
  banner?: ReactNode;
  details: VisitDetail[]; lines: VisitLine[]; fallback?: string; extra?: [string, string][];
  total: string; label: string;
  /** A notice or error, pinned above the total. */
  message?: ReactNode;
  /** The buttons at the bottom. */
  actions: ReactNode;
}) {
  return (<>
    <div style={S('display:flex;justify-content:flex-end;margin-bottom:-8px')}><button onClick={p.onClose} aria-label="Close" style={S(RING)}>{CLOSE}</button></div>
    <div style={S('display:flex;align-items:center;justify-content:space-between;gap:12px')}>
      <h2 style={S('margin:0;font-size:26px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;min-width:0')}>{p.title}</h2>
      {p.status}
    </div>
    {p.tags}
    <div style={S('display:flex;align-items:center;gap:14px;padding:16px;border:1px solid #E6E8EC;border-radius:24px')}>
      <Avatar name={p.name} photo={p.photo} size="xl" />
      <div style={S('flex:1 1 auto;min-width:0')}>
        <div style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em;line-height:1.2;overflow-wrap:anywhere')}>{p.name}</div>
        <div style={S('margin-top:2px;font-size:13px;color:#5E6673;overflow-wrap:anywhere')}>{p.sub}</div>
      </div>
      {p.clientAction}
    </div>
    {p.banner}
    <div className="sum-rows" style={S('padding:2px 16px;border:1px solid #E6E8EC;border-radius:24px;background:#FFFFFF')}>
      {p.details.map((d) => {
        const inner = (<>
          {d.photo !== undefined ? <span style={S('display:flex;margin:-4px 0')}><Avatar name={d.value} photo={d.photo} size="xs" /></span> : <Ico>{d.icon}</Ico>}
          <span style={S('min-width:0;overflow-wrap:anywhere')} aria-label={d.onPick ? undefined : d.label}>{d.value}</span>
          {d.onPick && <Icon name="next" color="#8A93A0" style={S('flex:0 0 auto;margin-left:auto')} />}
        </>), row = 'display:flex;align-items:center;gap:12px;padding:14px 0;font-size:15px';
        return d.onPick ? <button key={d.label} onClick={d.onPick} style={S(row + ';width:100%;box-sizing:border-box;border:0;background:transparent;font-family:inherit;color:#0E1116;text-align:left;cursor:pointer')}>{inner}</button> : <div key={d.label} style={S(row)}>{inner}</div>;
      })}
    </div>
    <div style={S('display:flex;flex-direction:column;gap:10px')}>
      <h3 style={S('margin:0;font-size:16px;font-weight:600;letter-spacing:-0.01em')}>Services</h3>
      {p.lines.map((l) => (
        <div key={l.key} style={S('display:flex;align-items:center;gap:12px')}>
          <span style={S('flex:0 0 4px;align-self:stretch;min-height:28px;border-radius:999px;background:#B9AEFB')} />
          <span style={S('flex:1 1 auto;min-width:0')}><span style={S('display:block;font-size:15px;font-weight:600;overflow-wrap:anywhere')}>{l.name}</span>{!!l.sub && <span style={S('display:block;font-size:13px;color:#5E6673')}>{l.sub}</span>}</span>
          <span style={S('flex:0 0 auto;font-size:15px;font-weight:500')}>{l.price}</span>
        </div>
      ))}
      {!p.lines.length && !!p.fallback && <div style={S('font-size:15px;color:#5E6673')}>{p.fallback}</div>}
    </div>
    {!!p.extra?.length && (
      <div className="sum-rows" style={S('padding:2px 16px;border:1px solid #E6E8EC;border-radius:24px')}>
        {p.extra.map(([l, v]) => <div key={l} style={S('display:flex;justify-content:space-between;gap:12px;padding:13px 0;font-size:15px')}><span style={S('color:#5E6673;overflow-wrap:anywhere')}>{l}</span><span style={S('font-weight:500;white-space:nowrap')}>{v}</span></div>)}
      </div>
    )}
    <div className="fe-b" style={S('position:sticky;bottom:-40px;margin:auto -20px -40px;padding:14px 20px 28px;background:#FFFFFF;border-top:1px solid #EEF0F3;display:flex;flex-direction:column;gap:12px')}>
      {p.message}
      <div>
        <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px')}><span style={S('color:#5E6673;font-size:14px')}>Total</span><span style={S('color:#5E6673;font-size:16px')}>{p.total}</span></div>
        <div style={S('display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-top:2px')}><span style={S('font-size:15px;font-weight:600')}>{p.label}</span><span style={S('font-size:20px;font-weight:600;letter-spacing:-0.02em')}>{p.total}</span></div>
      </div>
      {p.actions}
    </div>
  </>);
}
