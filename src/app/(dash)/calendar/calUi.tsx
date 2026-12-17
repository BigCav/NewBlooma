import { TONE, type ToneName } from '@/lib/tones';
import { BLACK as PRIMARY, CLOSE, KV_ROW, Notice, OUTLINE as SECOND, RING } from '@/components/ui';
export { PRIMARY, SECOND };
import { bookingStatus } from '@/lib/status';
import { duration, timeRange } from '@/lib/display';
import { S } from './pickers';
import type { Shifts } from '@/lib/cal-move';
import type { Gap, GapLine, Part } from '@/lib/gaps';
import type { CoPackage, CoProduct } from '../sales/shared';
import { fmtMin, type CalBlock, type CalBooking, type CalHours, type CalService, type CalSettings, type CalStaff } from '@/lib/cal';
export const HATCH = 'repeating-linear-gradient(135deg,#F7F8FA 0,#F7F8FA 8px,#ECEEF2 8px,#ECEEF2 16px)';
export const BLOCK_DURS_M: [number, string][] = [[30, duration(30)], [60, duration(60)], [120, duration(120)], [180, duration(180)], [-1, 'All day']];
export const METHODS: [string, string][] = [['card', 'Card'], ['cash', 'Cash'], ['gift_card', 'Gift card']];
export const TIP_OPTS: [number, string][] = [[0, 'No tip'], [10, '10%'], [15, '15%'], [20, '20%']];
export const STEP = 30;

/** @deprecated Status chips come from `bookingStatus()` in lib/status. Kept for one release so the inbox keeps compiling; it now reads that table. */
const kindStatus = { live: 'in_progress', confirmed: 'confirmed', done: 'completed', pending: 'pending' } as const;
export const chipTone: Record<string, { t: string; bg: string; fg: string }> = Object.fromEntries(
  Object.entries(kindStatus).map(([k, st]) => { const b = bookingStatus(st); return [k, { t: b.label, ...TONE[b.tone] }]; }),
);
/** A short text for a start and end in minutes: "2:00pm to 3:30pm". */
export const spanText = (a: number, b: number) => timeRange(fmtMin(a), fmtMin(b));
/** A note box in the colours of a tone (green good news, red a problem, purple a heads-up). */
export const noteTone = (t: ToneName) => note(TONE[t].bg, TONE[t].fg);
export const kindOf = (s: CalBooking['status']) => (s === 'checked_in' || s === 'in_progress' ? 'live' : s === 'completed' ? 'done' : s === 'pending' ? 'pending' : 'confirmed');
export const note = (bg: string, fg: string) => 'border-radius:16px;background:' + bg + ';color:' + fg + ';padding:12px 14px;font-size:13.5px;font-weight:500';
/** @deprecated Use RING from components/ui. */
export const CLOSE_BTN = RING;
export const H2S = 'margin:0;font-size:20px;font-weight:600;letter-spacing:-0.02em';
export const DLROW = KV_ROW;

/** @deprecated Use CLOSE from components/ui. */
export function CloseX() { return CLOSE; }

/** A success message on the calendar: it floats above the page and goes by itself. */
export function NoticeBar({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  return <Notice onDone={onDismiss}>{text}</Notice>;
}
export const Mag = ({ size, color }: { size: number; color: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>;

/** A booking as the calendar page builds it: the usual fields plus what its sale came to (tip and discount included), for the refund. */
export type CalBk = CalBooking & { saleCents?: number; /** Minutes booked per service (it can differ from the price list once an appointment has been stretched). */ lineMins?: Record<string, number>; /** There is an email or phone to tell them on. */ canTell?: boolean; hasEmail?: boolean;
  /** The waits in it, in minutes from its start, and the services they come from. */ gaps?: Gap[]; lines?: GapLine[];
  /** Set when it repeats: every date of the repeat has the same one. */ seriesId?: string | null };
export type Avail = { key: string; busy: Part[]; waits: Part[]; open: boolean; from: number; to: number } | null;
export type Props = {
  day: string; today: string; view: 'day' | 'week'; nowMin: number; team: CalStaff[]; bookings: CalBk[]; blocks: CalBlock[]; hours: CalHours[]; services: CalService[];
  /** Days the salon is closed (date to reason), on top of the weekly hours. */
  closed?: Record<string, string>;
  /** Who works when (the calendar page only). */
  shifts?: Shifts;
  offers: Record<string, string[]>; cfg: CalSettings; slug: string; tz: string; recent: { id: string; name: string; phone?: string }[]; products?: CoProduct[]; packages?: Record<string, CoPackage[]>; terminal?: boolean; initialNew?: boolean; initialClient?: string; /** With `initialClient`: the id of that existing client, so the booking goes on them instead of a new client with the same name. */ initialClientId?: string; initialSel?: string; staffFilter: string; remoteSearch?: boolean;
  /** Set when the new-appointment sheet is opened from another page: called instead of staying on the calendar. */
  onCreated?: (r: { id?: string; day: string }) => void;
};

