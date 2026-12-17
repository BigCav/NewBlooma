// Makes an Excel file (.xlsx) from rows, in the browser, with nothing to install. It opens in Excel, Google Sheets and Numbers.
// Excel and not CSV because a CSV loses the 0 at the front of phone numbers, guesses at dates, and runs a name that starts with "=" as a formula.
// Here text is always text, money and dates are real ones that add up and sort, and the headings are in bold with filters.

export type CellType = 'text' | 'phone' | 'money' | 'int' | 'day' | 'time' | 'pct';
/** Money is in cents, a day is "2026-12-18", a time is minutes after midnight, and a percentage is 0 to 100. */
export type Value = string | number | null;
/** A cell of its own kind, for a sheet of labels and figures. */
export type Cell = Value | { v: Value; t: CellType; b?: boolean };
export type Sheet = { name: string; cols: { h: string; w: number; t: CellType }[]; rows: Cell[][]; /** Filter arrows on the headings. */ filter?: boolean };
type Bytes = Uint8Array<ArrayBuffer>;

// Positions in the list of formats in STYLES below.
const STYLE: Record<CellType, number> = { text: 0, money: 2, day: 3, time: 4, int: 5, pct: 6, phone: 7 };
const BOLD: Partial<Record<CellType, number>> = { text: 1, money: 8, int: 9 };

// Characters an XML file may not hold, or half of a split emoji, would make Excel call the whole file damaged.
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '').slice(0, 32000);
const esc = (s: string) => clean(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 0 is A, 25 is Z, 26 is AA. */
export const colName = (i: number): string => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
/** Excel counts days from 30 December 1899. */
export const daySerial = (ymd: string) => Math.round(Date.parse(ymd + 'T00:00:00Z') / 86400000) + 25569;

function cellXml(ref: string, c: Cell, t: CellType): string {
  const o = c !== null && typeof c === 'object' ? c : null, v = o ? o.v : (c as Value), k = o ? o.t : t, s = (o?.b ? BOLD[k] : undefined) ?? STYLE[k];
  if (v === null || v === '') return '';
  if (k === 'text' || k === 'phone') return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(String(v))}</t></is></c>`;
  const n = k === 'day' ? daySerial(String(v)) : k === 'money' ? Math.round(Number(v)) / 100 : k === 'time' ? Number(v) / 1440 : k === 'pct' ? Number(v) / 100 : Number(v);
  return Number.isFinite(n) ? `<c r="${ref}" s="${s}"><v>${n === 0 ? 0 : n}</v></c>` : '';
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006';

function sheetXml(s: Sheet): string {
  const end = colName(s.cols.length - 1) + (s.rows.length + 1);
  const head = s.cols.map((c, i) => (c.h ? `<c r="${colName(i)}1" s="1" t="inlineStr"><is><t>${esc(c.h)}</t></is></c>` : '')).join('');
  const rows = s.rows.map((r, y) => `<row r="${y + 2}">${s.cols.map((c, x) => cellXml(colName(x) + (y + 2), r[x] ?? null, c.t)).join('')}</row>`).join('');
  return XML + `<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>`
    + `<cols>${s.cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.w}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${head}</row>${rows}</sheetData>`
    + (s.filter && s.rows.length ? `<autoFilter ref="A1:${end}"/>` : '') + (s.rows.length ? `<ignoredErrors><ignoredError sqref="A1:${end}" numberStoredAsText="1"/></ignoredErrors>` : '') + '</worksheet>';
}

// Each pair is a number format and a font (1 is bold): text, bold text, money, day, time, whole number, percentage, phone, bold money, bold whole number.
const FORMATS = [[0, 0], [0, 1], [164, 0], [165, 0], [166, 0], [3, 0], [9, 0], [49, 0], [164, 1], [3, 1]];
const STYLES = XML + `<styleSheet xmlns="${MAIN}"><numFmts count="3"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00;\\-&quot;$&quot;#,##0.00"/><numFmt numFmtId="165" formatCode="d\\ mmm\\ yyyy"/><numFmt numFmtId="166" formatCode="h:mm\\ AM/PM"/></numFmts>`
  + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts>'
  + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
  + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${FORMATS.length}">`
  + FORMATS.map(([n, f]) => `<xf numFmtId="${n}" fontId="${f}" fillId="0" borderId="0" xfId="0"${n ? ' applyNumberFormat="1"' : ''}${f ? ' applyFont="1"' : ''}/>`).join('')
  + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

/** Sheet names: at most 31 characters, none of []:*?/\ and no two the same. */
function sheetNames(list: Sheet[]) {
  const used = new Set<string>();
  return list.map((s) => {
    const base = s.name.replace(/[[\]:*?/\\]/g, ' ').trim().slice(0, 28) || 'Sheet';
    let n = base, i = 2;
    while (used.has(n.toLowerCase())) n = `${base} ${i++}`;
    used.add(n.toLowerCase());
    return n;
  });
}

/** The small XML files inside, each with its name. */
export function xlsxFiles(sheets: Sheet[]): [string, string][] {
  const names = sheetNames(sheets), ids = sheets.map((_, i) => i + 1), KIND = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return [
    ['[Content_Types].xml', XML + `<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${KIND}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${KIND}.styles+xml"/>${ids.map((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="${KIND}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', XML + `<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', XML + `<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${ids.map((i) => `<sheet name="${esc(names[i - 1])}" sheetId="${i}" r:id="rId${i}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', XML + `<Relationships xmlns="${PKG}/relationships">${ids.map((i) => `<Relationship Id="rId${i}" Type="${REL}/worksheet" Target="worksheets/sheet${i}.xml"/>`).join('')}<Relationship Id="rId${ids.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ];
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** Squeezed where the browser can, or null where it cannot and the file is stored as it is: both are ordinary zip files. */
async function squeeze(b: Bytes): Promise<Bytes | null> {
  try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch { return null; }
}

/** An .xlsx file is a zip of small XML files. */
export async function makeXlsx(sheets: Sheet[]): Promise<Bytes> {
  const enc = new TextEncoder(), out: Bytes[] = [], dir: Bytes[] = [], files = xlsxFiles(sheets);
  let at = 0;
  for (const [name, text] of files) {
    const raw = enc.encode(text) as Bytes, small = await squeeze(raw), data = small ?? raw, nm = enc.encode(name) as Bytes, crc = crc32(raw);
    // The entry before the file and the one in the list at the end hold the same facts; the second has two more bytes in front.
    const entry = (size: number, mark: number, from: number) => {
      const b = new Uint8Array(size), v = new DataView(b.buffer);
      v.setUint32(0, mark, true);
      [20, 0x0800, small ? 8 : 0, 0, 0x21].forEach((n, i) => v.setUint16(from + i * 2, n, true));
      [crc, data.length, raw.length].forEach((n, i) => v.setUint32(from + 10 + i * 4, n, true));
      v.setUint16(from + 22, nm.length, true);
      return { b, v };
    };
    const first = entry(30, 0x04034b50, 4), last = entry(46, 0x02014b50, 6);
    last.v.setUint16(4, 20, true); last.v.setUint32(42, at, true);
    out.push(first.b, nm, data); dir.push(last.b, nm); at += 30 + nm.length + data.length;
  }
  const end = new Uint8Array(22), v = new DataView(end.buffer);
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true);
  v.setUint32(12, dir.reduce((a, b) => a + b.length, 0), true); v.setUint32(16, at, true);
  const all = [...out, ...dir, end], file = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
  let o = 0;
  for (const p of all) { file.set(p, o); o += p.length; }
  return file;
}
