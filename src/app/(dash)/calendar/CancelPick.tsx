'use client';
import { useState } from 'react';
import { CANCEL_REASONS } from '@/lib/cal';
import { S } from './s';
import { DANGER, OUTLINE, FilterChip, dim } from '@/components/ui';

/** Asks why a booking is being cancelled, so the reason shows in reports. "Client cancelled" is chosen to begin with, as it is the usual one. */
export function CancelPick({ name, mobile, busy, later, onConfirm, onBack }: { name: string; mobile: boolean; busy: boolean; /** It repeats, and more dates follow this one. */ later?: boolean; onConfirm: (reason: string, later: boolean) => void; onBack: () => void }) {
  const [reason, setReason] = useState<string>(CANCEL_REASONS[0]);
  const [all, setAll] = useState(false);
  return (
    <div role="group" aria-labelledby="cancel-why" style={S('display:flex;flex-direction:column;gap:12px;padding-top:4px')}>
      <div id="cancel-why" style={S('font-size:14px;font-weight:600')}>Why is {name}&apos;s appointment being cancelled?</div>
      <div style={S('display:flex;flex-wrap:wrap;gap:8px')}>
        {CANCEL_REASONS.map((r) => <FilterChip key={r} on={reason === r} phone={mobile} onClick={() => setReason(r)}>{r}</FilterChip>)}
      </div>
      {later && (<>
        <div id="cancel-which" style={S('font-size:14px;font-weight:600')}>Which ones?</div>
        <div role="group" aria-labelledby="cancel-which" style={S('display:flex;flex-wrap:wrap;gap:8px')}>
          <FilterChip on={!all} phone={mobile} onClick={() => setAll(false)}>Only this one</FilterChip>
          <FilterChip on={all} phone={mobile} onClick={() => setAll(true)}>This and later ones</FilterChip>
        </div>
        {all && <p style={S('margin:0;font-size:13px;color:#5E6673')}>Any that are already paid for stay booked.</p>}
      </>)}
      <div style={S('display:flex;gap:10px')}>
        <button onClick={onBack} disabled={busy} style={S(OUTLINE + dim(busy))}>Keep appointment</button>
        <button onClick={() => onConfirm(reason, !!later && all)} disabled={busy} style={S(DANGER + dim(busy))}>{busy ? 'Cancelling…' : all && later ? 'Cancel them' : 'Cancel appointment'}</button>
      </div>
    </div>
  );
}
