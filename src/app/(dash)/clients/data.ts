import { minutesOfDay, time12, ymd } from '@/lib/format';
import type { Ctx } from '@/lib/session';
import { MONTHS_FULL } from '@/lib/cal';
import type { ClientRow, Tag } from './shared';

const MON = MONTHS_FULL.map((m) => m.slice(0, 3));
export function fmtDay(iso: string, tz: string, today: string) {
  const y = ymd(iso, tz);
  if (y === today) return 'Today';
  const [Y, M, D] = y.split('-').map(Number);
  return `${D} ${MON[M - 1]}` + (String(Y) !== today.slice(0, 4) ? ' ' + Y : '');
}
const pad = (n: number) => String(n).padStart(2, '0');
/** "2026-12-18 14:30" in the salon's own time: it sorts as it reads. */
const stamp = (iso: string | null, tz: string) => { if (!iso) return null; const m = minutesOfDay(iso, tz); return `${ymd(iso, tz)} ${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
export function fmtClock(iso: string, tz: string) { return time12(iso, tz); }

export type Overview = { rows: ClientRow[]; count: number; newThisMonth: number; rebookRate: string; recentIds: string[] };

/** Tag rules: Lapsed = has visited but not in 90 days and nothing booked; New = two visits or fewer; otherwise Regular. */
export async function loadOverview(ctx: Pick<Ctx, 'sb' | 'salon'>): Promise<Overview> {
  // The database hands over at most 1,000 rows at a time, so a salon with more clients than that takes more than one go.
  const data: any[] = [];
  for (let at = 0; ; at += 1000) {
    const { data: part } = await ctx.sb.rpc('client_overview').order('name').order('id').range(at, at + 999);
    data.push(...((part ?? []) as any[]));
    if ((part ?? []).length < 1000) break;
  }
  const tz = ctx.salon.timezone, today = ymd(new Date(), tz), now = Date.now();
  const list = data.sort((a, b) => (b.last_at ?? '').localeCompare(a.last_at ?? '') || String(b.created_at).localeCompare(String(a.created_at)));
  let withVisit = 0, rebooked = 0, newMonth = 0;
  const rows: ClientRow[] = list.map((r) => {
    const visits = r.visits as number;
    if (visits > 0) withVisit++; if (visits > 1) rebooked++;
    if (ymd(r.created_at, tz).slice(0, 7) === today.slice(0, 7)) newMonth++;
    const lapsed = visits > 0 && !r.next_at && now - new Date(r.last_at).getTime() > 90 * 86400e3;
    const tag: Tag = lapsed ? 'Lapsed' : visits <= 2 ? 'New' : 'Regular';
    const live = r.next_status === 'checked_in' || r.next_status === 'in_progress';
    const next = !r.next_at ? 'Not booked' : live ? 'In progress' : `${fmtDay(r.next_at, tz, today)}, ${fmtClock(r.next_at, tz)}`;
    return {
      id: r.id, name: r.name, email: r.email ?? '', phone: r.phone ?? '', tag,
      last: r.last_at ? fmtDay(r.last_at, tz, today) : 'None yet', lastService: r.last_service ?? 'No visits', next, staff: r.usual_staff ?? 'Not set',
      visits, spentCents: Number(r.spent_cents), lastAt: stamp(r.last_at, tz), nextAt: stamp(r.next_at, tz), since: ymd(r.created_at, tz),
    };
  });
  return { rows, count: rows.length, newThisMonth: newMonth, rebookRate: withVisit ? Math.round((rebooked / withVisit) * 100) + '%' : '0%', recentIds: rows.map((r) => r.id) };
}
