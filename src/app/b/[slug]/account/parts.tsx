// Small pieces shared by the client's account pages.
import { S } from '@/app/(dash)/calendar/pickers';

/** A white card on the grey page, like the salon page's cards. Its padding comes from the acct-card class (24px, 20px on a phone). */
export const ACCT_CARD = 'box-sizing:border-box;background:#FFFFFF;border:1px solid #E6E8EC;border-radius:24px;display:flex;flex-direction:column;gap:16px';
/** A text link in the page's ink, underlined, with a 44px touch area. */
export const INK_LINK = 'border:0;background:transparent;padding:0;min-height:44px;color:#0E1116;font:inherit;font-size:14px;font-weight:500;text-decoration:underline;text-underline-offset:3px;cursor:pointer';

/** The spinner inside a button while it waits on the server. */
export function Busy({ size = 18 }: { size?: number }) {
  return (
    <svg className="tp-spin" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={S('flex:0 0 auto')}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
