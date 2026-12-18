// THE one icon set for places in the app: the menu, the phone tabs, the More page and empty screens all draw from here,
// at one line weight, so an icon looks the same wherever it shows.
import type { ReactNode } from 'react';

const S = (children: ReactNode, size = 20, sw = 1.8) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const GLYPH: Record<string, (s?: number, w?: number) => ReactNode> = {
  calendar: (s, w) => S(<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>, s, w),
  inbox: (s, w) => S(<><path d="M3.5 13.5 6 5.5h12l2.5 8" /><path d="M3.5 13.5V18a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-4.5h-5l-1 2h-4l-1-2z" /></>, s, w),
  clients: (s, w) => S(<><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6M18.5 14.8c1.6.8 2.6 2.4 3 5.2" /></>, s, w),
  waitlist: (s, w) => S(<><path d="M12 7v5l3 2" /><circle cx="12" cy="12" r="8.5" /></>, s, w),
  services: (s, w) => S(<><circle cx="6" cy="7" r="2.5" /><circle cx="6" cy="17" r="2.5" /><path d="M8 8.5 20 18M8 15.5 20 6" /></>, s, w),
  team: (s, w) => S(<><rect x="4" y="3.5" width="16" height="17" rx="3" /><circle cx="12" cy="10" r="2.5" /><path d="M7.5 17c.6-2 2.4-3 4.5-3s3.9 1 4.5 3" /></>, s, w),
  payroll: (s, w) => S(<><circle cx="12" cy="12" r="8.5" /><path d="M14.6 9.3c-.5-.9-1.4-1.3-2.6-1.3-1.5 0-2.6.8-2.6 1.9 0 2.8 5.2 1.4 5.2 4.1 0 1.2-1.2 2-2.6 2-1.2 0-2.2-.5-2.7-1.4M12 6.3V8M12 16v1.7" /></>, s, w),
  sales: (s, w) => S(<><rect x="3" y="6" width="18" height="12.5" rx="3" /><path d="M3 10.5h18M7 15h3" /></>, s, w),
  products: (s, w) => S(<><path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16z" /><path d="M3.5 8 12 12.5 20.5 8M12 12.5v8" /></>, s, w),
  reviews: (s, w) => S(<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z" />, s, w),
  reports: (s, w) => S(<path d="M5 20v-7M12 20V5M19 20V10" />, s, w),
  store: (s, w) => S(<><path d="M4 9.5 5.2 4.5h13.6L20 9.5" /><path d="M4 9.5a2.67 2.67 0 0 0 5.33 0 2.67 2.67 0 0 0 5.34 0A2.67 2.67 0 0 0 20 9.5" /><path d="M5 12.5V20h14v-7.5" /><path d="M10 20v-4.5h4V20" /></>, s, w),
  settings: (s, w) => S(<><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>, s, w),
  packages: (s, w) => S(<><path d="M12 3.5 3.5 8 12 12.5 20.5 8z" /><path d="M3.5 12 12 16.5 20.5 12M3.5 16 12 20.5 20.5 16" /></>, s, w),
  gift: (s, w) => S(<><rect x="4" y="9" width="16" height="11" rx="2" /><path d="M12 9v11M4 13h16M12 9c-1.5-3-5-3-5-.5S10.5 9 12 9zm0 0c1.5-3 5-3 5-.5S13.5 9 12 9z" /></>, s, w),
  marketing: (s, w) => S(<><path d="M4 10.5v3a1 1 0 0 0 1 1h2.5L15 18.5v-13L7.5 9.5H5a1 1 0 0 0-1 1z" /><path d="M18 9.5a3.5 3.5 0 0 1 0 5" /></>, s, w),
  catalogue: (s, w) => S(<><path d="M3.5 12.2V5a1.5 1.5 0 0 1 1.5-1.5h7.2l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.6 6.6a1.5 1.5 0 0 1-2.1 0z" /><circle cx="8.5" cy="8.5" r="1.5" /></>, s, w),
  more: (s, w) => S(<><circle cx="5.5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18.5" cy="12" r="1.2" /></>, s, w),
  signout: (s, w) => S(<><path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10" /><path d="M15 8l4 4-4 4M19 12H9.5" /></>, s, w),
  dailySummary: (s, w) => S(<><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>, s, w),
  clientForms: (s, w) => S(<><rect x="5" y="3.5" width="14" height="17" rx="2.5" /><path d="M9 9h6M9 13h6M9 17h3" /></>, s, w),
  salonPage: (s, w) => S(<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4" /></>, s, w),
};

/** A place's icon, drawn at the app's one line weight. */
export function Glyph({ name, size = 20, color }: { name: keyof typeof GLYPH; size?: number; color?: string }) {
  return <span aria-hidden="true" style={{ display: 'inline-flex', color }}>{GLYPH[name]?.(size)}</span>;
}
