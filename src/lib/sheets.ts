// What goes in each spreadsheet. No fetching here, so the sums can be tested.
import { addDaysYmd, dayInfo } from './cal';
import type { Cell, Sheet } from './xlsx';

const DAY_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const METHOD: Record<string, string> = { card: 'Card', cash: 'Cash', gift_card: 'Gift card', package: 'Package' };
/** "18 Dec 2026", for file names and headings. */
export const dayText = (d: string) => { const i = dayInfo(d); return `${i.num} ${i.month.slice(0, 3)} ${d.slice(0, 4)}`; };
export const spanText = (a: string, b: string) => (a === b ? dayText(a) : `${dayText(a)} to ${dayText(b)}`);

/** The runs of days offered for a sales download. `yearFrom` is the month the financial year starts in (4 for April; 1 is the plain year). */
export function saleSpans(today: string, yearFrom: number): { id: string; label: string; from: string; to: string }[] {
  const month = today.slice(0, 8) + '01', before = addDaysYmd(month, -1);
  const y = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) >= yearFrom ? 0 : 1), m = String(yearFrom).padStart(2, '0'), start = `${y}-${m}-01`;
  return [
    { id: 'month', label: 'This month', from: month, to: today }, { id: 'last', label: 'Last month', from: before.slice(0, 8) + '01', to: before },
    { id: 'year', label: yearFrom === 1 ? 'This year' : 'This financial year', from: start, to: today }, { id: 'lastyear', label: yearFrom === 1 ? 'Last year' : 'Last financial year', from: `${y - 1}-${m}-01`, to: addDaysYmd(start, -1) },
  ];
}

export type ClientOut = { id: string; name: string; email: string; phone: string; tag: string; visits: number; spentCents: number; /** "2026-12-18 14:30" in the salon's own time. */ lastAt: string | null; lastService: string; nextAt: string | null; staff: string; since: string };
/** `marketing`: the clients whose Marketing messages switch is on. */
export function clientsBook(rows: ClientOut[], marketing: Set<string>): Sheet[] {
  return [{
    name: 'Clients', filter: true,
    cols: [
      { h: 'Name', w: 26, t: 'text' }, { h: 'Email', w: 32, t: 'text' }, { h: 'Phone', w: 16, t: 'phone' }, { h: 'Status', w: 11, t: 'text' }, { h: 'Visits', w: 9, t: 'int' }, { h: 'Spent', w: 13, t: 'money' },
      { h: 'Last visit', w: 14, t: 'day' }, { h: 'Last service', w: 30, t: 'text' }, { h: 'Next appointment', w: 19, t: 'day' }, { h: 'Usual team member', w: 22, t: 'text' }, { h: 'Client since', w: 14, t: 'day' }, { h: 'Marketing messages', w: 21, t: 'text' },
    ],
    rows: rows.map((c) => [c.name, c.email, c.phone, c.tag, c.visits, c.spentCents, c.lastAt?.slice(0, 10) ?? null, c.lastAt ? c.lastService : null, c.nextAt?.slice(0, 10) ?? null, c.staff === 'Not set' ? null : c.staff, c.since || null, marketing.has(c.id) ? 'Yes' : 'No']),
  }];
}

/** One sale on the day it was paid, or one refund on the day the money went back. Amounts are in cents and never below zero; the sheet turns a refund's negative. */
export type SaleOut = { refund: boolean; day: string; min: number; ref: string; client: string; items: string; staff: string; method: string; price: number; discount: number; tip: number; gst: number; total: number; surcharge: number };
/** The same rules as the Daily summary, so the two always agree: money counts on the day it came in, refunds on the day they went out. */
export function salesBook(list: SaleOut[], from: string, to: string): Sheet[] {
  const rows = [...list].sort((a, b) => a.day.localeCompare(b.day) || a.min - b.min), sold = rows.filter((s) => !s.refund), back = rows.filter((s) => s.refund);
  const sum = (l: SaleOut[], k: 'total' | 'discount' | 'tip' | 'gst') => l.reduce((t, s) => t + s[k], 0);
  const extra = rows.some((s) => s.surcharge > 0), ways = [...new Set(rows.map((s) => s.method))].sort();
  const m = (label: string, v: number, b = false): Cell[] => [{ v: label, t: 'text', b }, { v, t: 'money', b }];
  return [{
    name: 'Sales', filter: true,
    cols: [
      { h: 'Date', w: 14, t: 'day' }, { h: 'Time', w: 11, t: 'time' }, { h: 'Type', w: 9, t: 'text' }, { h: 'Booking', w: 11, t: 'text' }, { h: 'Client', w: 24, t: 'text' }, { h: 'Items', w: 44, t: 'text' }, { h: 'Team member', w: 20, t: 'text' }, { h: 'Paid with', w: 12, t: 'text' },
      { h: 'Price', w: 13, t: 'money' }, { h: 'Discount', w: 13, t: 'money' }, { h: 'Tip', w: 12, t: 'money' }, { h: 'GST', w: 12, t: 'money' }, { h: 'Total', w: 13, t: 'money' }, ...(extra ? [{ h: 'Card surcharge', w: 17, t: 'money' as const }] : []),
    ],
    rows: rows.map((s) => {
      const k = s.refund ? -1 : 1;
      return [s.day, s.min, s.refund ? 'Refund' : 'Sale', s.ref, s.client, s.items, s.staff, s.method, s.price * k, -s.discount * k, s.tip * k, s.gst * k, s.total * k, ...(extra ? [s.surcharge || null] : [])];
    }),
  }, {
    name: 'Totals', cols: [{ h: spanText(from, to), w: 34, t: 'text' }, { h: '', w: 16, t: 'money' }],
    rows: [
      m('Total taken', sum(sold, 'total')), m('Refunds', -sum(back, 'total')), m('Net takings', sum(sold, 'total') - sum(back, 'total'), true), [],
      ['Sales', { v: sold.length, t: 'int' }], ['Refunds made', { v: back.length, t: 'int' }], m('Discounts given', sum(sold, 'discount')), m('Tips', sum(sold, 'tip')), [],
      m('GST on sales', sum(sold, 'gst')), m('GST on refunds', -sum(back, 'gst')), m('GST after refunds', sum(sold, 'gst') - sum(back, 'gst'), true), [],
      [{ v: 'Net takings by payment method', t: 'text', b: true }], ...ways.map((w) => m(w || 'Not recorded', sum(sold.filter((s) => s.method === w), 'total') - sum(back.filter((s) => s.method === w), 'total'))),
    ],
  }];
}

type Change = [string, string];
export type ReportIn = {
  id: string; label: string; prev: string; from: string; to: string; revenue: number; appts: number; rebook: number; fresh: number; hasClients: boolean;
  d: { revenue: Change; appts: Change; avg: Change; rebook: Change }; bars: [string, number][]; /** Booked revenue on each day that has any. */ days: [string, number][]; team: [string, number, number, string][];
};
export type ServiceOut = { id: string; name: string; n: number; cents: number };
export function reportBook(p: ReportIn, services: ServiceOut[], heat: { label: string; values: number[] }[]): Sheet[] {
  const by = new Map(p.days), all: Cell[][] = [];
  for (let d = p.from; d <= p.to; d = addDaysYmd(d, 1)) all.push([d, dayInfo(d).weekday, by.get(d) ?? 0]);
  return [
    { name: 'Summary', cols: [{ h: `${p.label}, ${spanText(p.from, p.to)}`, w: 42, t: 'text' }, { h: '', w: 15, t: 'money' }, { h: `Compared with ${p.prev}`, w: 36, t: 'text' }], rows: [
      ['Booked revenue', p.revenue, p.d.revenue[0]], ['Appointments', { v: p.appts, t: 'int' }, p.d.appts[0]], ['Average per appointment', p.appts ? p.revenue / p.appts : 0, p.d.avg[0]], ['Rebook rate', { v: p.rebook, t: 'pct' }, p.d.rebook[0]],
      ...(p.hasClients ? [['New clients', { v: p.fresh, t: 'pct' }], ['Returning clients', { v: 100 - p.fresh, t: 'pct' }]] as Cell[][] : []),
    ] },
    p.id === 'today'
      ? { name: 'Revenue by hour', cols: [{ h: 'Hour', w: 12, t: 'text' }, { h: 'Booked revenue', w: 18, t: 'money' }], rows: p.bars.map(([h, c]) => [h, c]) }
      : { name: 'Revenue by day', filter: true, cols: [{ h: 'Date', w: 14, t: 'day' }, { h: 'Day', w: 13, t: 'text' }, { h: 'Booked revenue', w: 18, t: 'money' }], rows: all },
    { name: 'Services', filter: true, cols: [{ h: 'Service', w: 34, t: 'text' }, { h: 'Appointments', w: 16, t: 'int' }, { h: 'Booked revenue', w: 18, t: 'money' }], rows: [...services].sort((a, b) => b.cents - a.cents || a.name.localeCompare(b.name)).map((s) => [s.name, s.n, s.cents]) },
    { name: 'Team', filter: true, cols: [{ h: 'Team member', w: 26, t: 'text' }, { h: 'Booked revenue', w: 18, t: 'money' }, { h: 'Available time booked', w: 24, t: 'pct' }], rows: p.team.map((t) => [t[0], t[1], t[2]]) },
    { name: 'Busiest times', cols: [{ h: 'Time booked, last 8 weeks', w: 27, t: 'text' }, ...DAY_FULL.map((h) => ({ h, w: 12, t: 'pct' as const }))], rows: heat.map((r) => [r.label, ...r.values]) },
  ];
}
