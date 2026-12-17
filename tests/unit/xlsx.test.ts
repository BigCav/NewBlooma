import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { clientsBook, reportBook, saleSpans, salesBook, type SaleOut } from '@/lib/sheets';
import { colName, crc32, daySerial, makeXlsx, xlsxFiles, type Sheet } from '@/lib/xlsx';

const sheet = (s: Sheet[], n = 1) => xlsxFiles(s).find(([f]) => f === `xl/worksheets/sheet${n}.xml`)![1];
const value = (c: unknown) => (c !== null && typeof c === 'object' ? (c as { v: unknown }).v : c);

describe('the Excel file', () => {
  it('names columns past Z and counts days as Excel does', () => { expect([0, 25, 26, 701, 702].map(colName)).toEqual(['A', 'Z', 'AA', 'ZZ', 'AAA']); expect(daySerial('2026-01-01')).toBe(46023); });
  it('is a zip whose files come back out whole', async () => {
    const f = Buffer.from(await makeXlsx([{ name: 'A', cols: [{ h: 'Name', w: 10, t: 'text' }], rows: [['Tāne 🙂']] }]));
    const count = f.readUInt16LE(f.length - 12); let at = f.readUInt32LE(f.length - 6);
    const got: Record<string, string> = {};
    for (let i = 0; i < count; i++) {
      expect(f.readUInt32LE(at)).toBe(0x02014b50);
      const way = f.readUInt16LE(at + 10), crc = f.readUInt32LE(at + 16), size = f.readUInt32LE(at + 20), nl = f.readUInt16LE(at + 28), off = f.readUInt32LE(at + 42), name = f.toString('utf8', at + 46, at + 46 + nl);
      expect(f.readUInt32LE(off)).toBe(0x04034b50);
      const body = f.subarray(off + 30 + nl, off + 30 + nl + size), raw = way === 8 ? inflateRawSync(body) : body;
      expect(crc32(raw)).toBe(crc); got[name] = raw.toString('utf8'); at += 46 + nl;
    }
    expect(Object.keys(got)).toHaveLength(6);
    expect(got['xl/worksheets/sheet1.xml']).toContain('Tāne 🙂');
  });
  it('keeps the 0 on a phone number, never runs a name as a formula, and drops what would damage the file', () => {
    const x = sheet([{ name: 'A', cols: [{ h: 'N', w: 9, t: 'text' }, { h: 'P', w: 9, t: 'phone' }], rows: [['=HYPERLINK("x")&<b>\u0007\uD83D', '021234567']] }]);
    expect(x).toContain('>021234567</t>'); expect(x).toContain('>=HYPERLINK(&quot;x&quot;)&amp;&lt;b&gt;</t>'); expect(x).not.toContain('<f>');
  });
  it('gives sheets names Excel allows', () => {
    const n = (name: string): Sheet => ({ name, cols: [{ h: 'A', w: 9, t: 'text' }], rows: [] });
    const wb = xlsxFiles([n('a/b:c'), n('A B C'), n('x'.repeat(40))])[2][1];
    expect([...wb.matchAll(/<sheet name="([^"]*)"/g)].map((m) => m[1])).toEqual(['a b c', 'A B C 2', 'x'.repeat(28)]);
  });
});

const sale = (x: Partial<SaleOut>): SaleOut => ({ refund: false, day: '2026-12-01', min: 600, ref: '', client: 'Mia', items: 'Haircut', staff: 'Ana', method: 'Card', price: 11500, discount: 0, tip: 0, gst: 1500, total: 11500, surcharge: 0, ...x });
describe('the sales spreadsheet', () => {
  const list = [sale({ day: '2026-12-03', refund: true }), sale({}), sale({ method: 'Cash', price: 5000, discount: 500, tip: 300, gst: 587, total: 4800, min: 540 })];
  const [s, t] = salesBook(list, '2026-12-01', '2026-12-31');
  const total = (label: string) => value(t.rows.find((r) => value(r[0]) === label)![1]);
  it('lists them by time, with a refund as money going out', () => {
    expect(s.rows.map((r) => [r[0], r[2], r[12]])).toEqual([['2026-12-01', 'Sale', 4800], ['2026-12-01', 'Sale', 11500], ['2026-12-03', 'Refund', -11500]]);
    expect(s.rows[0].slice(8, 13)).toEqual([5000, -500, 300, 587, 4800]);
  });
  it('adds up as the Daily summary does', () => {
    expect([total('Total taken'), total('Refunds'), total('Net takings')]).toEqual([16300, -11500, 4800]);
    expect([total('GST on sales'), total('GST after refunds'), total('Tips'), total('Card'), total('Cash')]).toEqual([2087, 587, 300, 0, 4800]);
    expect(s.rows.reduce((a, r) => a + (r[12] as number), 0)).toBe(total('Net takings'));
  });
  it('has a surcharge column only when there is one', () => { expect(s.cols).toHaveLength(13); expect(salesBook([sale({ surcharge: 120 })], '2026-12-01', '2026-12-01')[0].cols).toHaveLength(14); });
  it('offers this and last month, and the financial year from April', () => {
    const f = (d: string, y = 4) => saleSpans(d, y).map((x) => `${x.from} ${x.to}`);
    expect(f('2026-12-18')).toEqual(['2026-12-01 2026-12-18', '2026-11-01 2026-11-30', '2026-04-01 2026-12-18', '2025-04-01 2026-03-31']);
    expect(f('2027-01-05').slice(1)).toEqual(['2026-12-01 2026-12-31', '2026-04-01 2027-01-05', '2025-04-01 2026-03-31']);
    expect(saleSpans('2026-12-18', 1)[2]).toMatchObject({ label: 'This year', from: '2026-01-01' });
  });
});

it('the client spreadsheet leaves empty what is not known', () => {
  const [c] = clientsBook([{ id: 'a', name: 'Mia', email: '', phone: '021', tag: 'New', visits: 0, spentCents: 0, lastAt: null, lastService: 'No visits', nextAt: '2026-12-20 09:30', staff: 'Not set', since: '2026-12-01' }], new Set(['a']));
  expect(c.rows[0]).toEqual(['Mia', '', '021', 'New', 0, 0, null, null, '2026-12-20', null, '2026-12-01', 'Yes']);
});

it('the report spreadsheet has every day, also the ones with nothing booked', () => {
  const d = { revenue: ['+5%', 'up'], appts: ['', ''], avg: ['', ''], rebook: ['', ''] } as never;
  const b = reportBook({ id: 'week', label: '7 days', prev: 'the previous 7 days', from: '2026-12-29', to: '2027-01-02', revenue: 300, appts: 0, rebook: 0, fresh: 0, hasClients: false, d, bars: [], days: [['2026-12-31', 300]], team: [['Ana', 300, 40, 'x']] }, [{ id: 's', name: 'Cut', n: 1, cents: 100 }, { id: 't', name: 'Colour', n: 1, cents: 200 }], []);
  expect(b[1].rows).toEqual([['2026-12-29', 'Tuesday', 0], ['2026-12-30', 'Wednesday', 0], ['2026-12-31', 'Thursday', 300], ['2027-01-01', 'Friday', 0], ['2027-01-02', 'Saturday', 0]]);
  expect(b[2].rows.map((r) => r[0])).toEqual(['Colour', 'Cut']);
});
