'use server';
// The rows behind the Download buttons, a page at a time so a long stretch never runs into a time or size limit. The owner only: a list of every
// client, or a year of takings, is not for everyone who can see one client or one sale.
import { addDaysYmd } from '@/lib/cal';
import { bookingRef } from '@/lib/display';
import { minutesOfDay, ymd, zonedToUtc } from '@/lib/format';
import { requireCtx } from '@/lib/session';
import { METHOD, type SaleOut, type ServiceOut } from '@/lib/sheets';

const PAGE = 500;
type Got<T> = { rows: T[]; more: boolean } | { error: string };
const FAIL = { error: 'That did not download. Try again in a moment.' }, NOT_YOURS = { error: 'Only the owner can download this.' };
const okDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
const startOf = (page: unknown) => (Number.isInteger(page) && (page as number) >= 0 && (page as number) < 10000 ? (page as number) * PAGE : 0);
/** The moments a run of days starts and ends in the salon's own time. */
const span = (from: string, to: string, tz: string) => [zonedToUtc(from, '00:00', tz).toISOString(), zonedToUtc(addDaysYmd(to, 1), '00:00', tz).toISOString()];

/** The ids of clients whose Marketing messages switch is on. */
export async function exportMarketing(page: number): Promise<Got<string>> {
  const { sb, staff } = await requireCtx();
  if (staff.app_role !== 'owner') return NOT_YOURS;
  const at = startOf(page), { data, error } = await sb.from('clients').select('id').eq('marketing', true).order('id').range(at, at + PAGE - 1);
  return error ? FAIL : { rows: data.map((c) => c.id as string), more: data.length === PAGE };
}

/** Sales by the day they were paid, or (refunds) by the day the money went back: the Daily summary's rules. */
export async function exportSales(from: string, to: string, refunds: boolean, page: number): Promise<Got<SaleOut>> {
  const { sb, staff, salon } = await requireCtx();
  if (staff.app_role !== 'owner') return NOT_YOURS;
  if (!okDay(from) || !okDay(to) || to < from) return { error: 'Choose a start date that is before the end date.' };
  const tz = salon.timezone, col = refunds ? 'refunded_at' : 'paid_at', at = startOf(page), [a, b] = span(from, to, tz);
  const { data, error } = await sb.from('sales')
    .select('id,method,subtotal_cents,discount_cents,tip_cents,tax_cents,total_cents,paid_at,refunded_at,clients(name),staff(name),bookings(ref_no),sale_items(label,qty),card_payments(surcharge_cents,status)')
    .in('status', refunds ? ['refunded'] : ['paid', 'refunded']).gte(col, a).lt(col, b).order(col).order('id').range(at, at + PAGE - 1);
  if (error) return FAIL;
  return {
    more: data.length === PAGE,
    rows: (data as any[]).map((s) => ({
      refund: !!refunds, day: ymd(s[col], tz), min: minutesOfDay(s[col], tz), ref: bookingRef(s.bookings?.ref_no), client: s.clients?.name ?? 'Walk-in', staff: s.staff?.name ?? 'Unassigned', method: METHOD[s.method] ?? '',
      items: (s.sale_items as { label: string; qty: number }[]).map((i) => i.label + (i.qty > 1 ? ` x${i.qty}` : '')).join(', '),
      price: s.subtotal_cents + s.discount_cents, discount: s.discount_cents, tip: s.tip_cents, gst: s.tax_cents, total: s.total_cents,
      surcharge: refunds ? 0 : ((s.card_payments ?? []) as { surcharge_cents: number; status: string }[]).filter((x) => x.status === 'approved' || x.status === 'refunded').reduce((t, x) => t + x.surcharge_cents, 0),
    })),
  };
}

/** Every service booked in a report's days, added up per page (the report on screen shows only the top five). Cancelled and missed appointments are left out, as there. */
export async function exportServices(from: string, to: string, page: number): Promise<Got<ServiceOut>> {
  const { sb, staff, salon } = await requireCtx();
  if (staff.app_role !== 'owner') return NOT_YOURS;
  if (!okDay(from) || !okDay(to) || to < from) return FAIL;
  const at = startOf(page), [a, b] = span(from, to, salon.timezone);
  const { data, error } = await sb.from('booking_services').select('service_id,price_cents,services(name),bookings!inner(starts_at,status)')
    .gte('bookings.starts_at', a).lt('bookings.starts_at', b).not('bookings.status', 'in', '(cancelled,no_show)').order('booking_id').order('service_id').range(at, at + PAGE - 1);
  if (error) return FAIL;
  const sum = new Map<string, ServiceOut>();
  for (const l of data as any[]) {
    const x = sum.get(l.service_id) ?? { id: l.service_id, name: l.services?.name ?? 'Service', n: 0, cents: 0 };
    x.n++; x.cents += l.price_cents; sum.set(l.service_id, x);
  }
  return { rows: [...sum.values()], more: data.length === PAGE };
}
