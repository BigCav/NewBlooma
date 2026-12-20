// One look for every email the site sends: grey page, white card, brand name on top, optional heading, body, buttons, small footer.
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

const FONT = "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** A paragraph of body text. Newlines inside it become line breaks. */
export const mailP = (text: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#0E1116">${esc(text).replace(/\n/g, '<br>')}</p>`;

/** A small grey note under the body. */
export const mailNote = (text: string) => `<p style="margin:14px 0 0;font-size:13px;line-height:1.5;color:#5E6673">${esc(text).replace(/\n/g, '<br>')}</p>`;

/** The site's black pill. A table cell with its own background colour, so mail apps keep it as a button. Gmail's dark mode on Android turns
 *  it into a light pill with dark text, which still reads as the main button. */
const INK = '#0E1116';
const LINE = '#E6E8EC';
const pill = (label: string, url: string, solid: boolean, size: 'md' | 'sm' = 'md') => {
  const pad = size === 'md' ? '15px 20px' : '11px 14px', fs = size === 'md' ? 15 : 14;
  const bg = solid ? INK : '#FFFFFF', fg = solid ? '#FFFFFF' : INK, bd = solid ? INK : LINE;
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate"><tr><td bgcolor="${bg}" align="center" style="background:${bg};border:1px solid ${bd};border-radius:999px;text-align:center">`
    + `<a href="${esc(url)}" style="display:block;color:${fg};text-decoration:none;font-weight:500;font-size:${fs}px;line-height:1.3;padding:${pad};text-align:center;border-radius:999px">${esc(label)}</a></td></tr></table>`;
};

/** The main button: a full-width black pill with its label centred. (The tone argument is kept so older callers still compile.) */
export const mailButton = (label: string, url: string, _tone: 'primary' | 'dark' = 'primary') =>
  `<div style="margin:22px 0 0">${pill(label, url, true)}</div>`;

/** Calendar buttons under the main button: a small grey label, then white pills with a thin border, side by side. */
export const mailLinks = (lead: string, links: { label: string; url: string }[]) =>
  `<p style="margin:22px 0 10px;font-size:13px;line-height:1.4;color:#5E6673">${esc(lead)}</p>`
  + `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate"><tr>${links.map((l, i) =>
    `<td width="${Math.floor(100 / links.length)}%" style="${i > 0 ? 'padding-left:5px;' : ''}${i < links.length - 1 ? 'padding-right:5px;' : ''}vertical-align:top">${pill(l.label, l.url, false, 'sm')}</td>`).join('')}</tr></table>`;

/** The line at the bottom of a marketing message that lets the client stop receiving them. */
export const mailUnsub = (url: string) =>
  `<p style="margin:22px 0 0;font-size:12.5px;line-height:1.5;color:#5E6673">You are getting this because you agreed to hear from us. <a href="${esc(url)}" style="color:#5E6673">Unsubscribe</a></p>`;

/** The appointment as rows in a white box with a thin border, like the site's Your booking card: the label on the left in grey, the value
 *  on the right, a fine line between rows. Empty values are left out. */
export function mailDetails(rows: [string, string | null | undefined][]) {
  const shown = rows.filter((r): r is [string, string] => !!r[1]);
  if (!shown.length) return '';
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border:1px solid ${LINE};border-radius:16px;background:#FFFFFF;margin:6px 0 4px"><tbody>${shown.map(([l, v], i) => {
    const top = i === 0 ? '' : `border-top:1px solid #EEF0F3;`;
    return `<tr><td style="${top}padding:13px 0 13px 16px;font-size:14px;line-height:1.4;color:#5E6673;white-space:nowrap;vertical-align:top;width:1%">${esc(l)}</td>`
      + `<td style="${top}padding:13px 16px 13px 16px;font-size:15px;line-height:1.4;font-weight:500;color:${INK};text-align:right;vertical-align:top">${esc(v)}</td></tr>`;
  }).join('')}</tbody></table>`;
}

/** The plain-text twin of mailDetails. */
export const textDetails = (rows: [string, string | null | undefined][]) => rows.filter((r) => r[1]).map(([l, v]) => `${l}: ${v}`).join('\n');

/** Wraps a body in the shared frame: grey page, white card like the site's, the salon's name on top, the title, the body, a small footer.
 *  `body` is html that is already escaped; `footer` is plain text. */
export function mailShell(o: { brand: string; heading?: string; body: string; footer?: string; preheader?: string }) {
  const pre = o.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#F4F5F7">${esc(o.preheader)}</div>` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head>`
    + `<body style="margin:0;padding:0;background:#F4F5F7"><div style="background:#F4F5F7;padding:24px 12px 28px;font-family:${FONT};color:${INK}">${pre}`
    + `<div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid ${LINE};border-radius:24px;padding:28px 24px">`
    + `<div style="font-size:17px;line-height:1.2;font-weight:600;letter-spacing:-0.01em;color:${INK};margin:0 0 22px">${esc(o.brand)}</div>`
    + (o.heading ? `<h1 style="margin:0 0 10px;font-size:26px;line-height:1.15;font-weight:600;letter-spacing:-0.03em;color:${INK}">${esc(o.heading)}</h1>` : '')
    + o.body
    + `</div>`
    + `<div style="max-width:520px;margin:16px auto 0;text-align:center;font-size:12.5px;line-height:1.5;color:#5E6673">${esc(o.footer ?? o.brand)}</div></div></body></html>`;
}

/** Two buttons side by side: the main action as the black pill, the second as a white pill with a thin border. */
export const mailButtonPair = (a: { label: string; url: string }, b: { label: string; url: string }) =>
  `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:22px;border-collapse:separate"><tr>`
  + `<td width="50%" style="padding-right:5px;vertical-align:top">${pill(a.label, a.url, true)}</td>`
  + `<td width="50%" style="padding-left:5px;vertical-align:top">${pill(b.label, b.url, false)}</td>`
  + `</tr></table>`;
