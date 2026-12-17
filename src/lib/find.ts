// Search everywhere: how what was typed is read, and how matches are put in order. No database here, so it can be tested on its own.
import { refDigits } from './display';

export type Hit = { id: string; href: string; title: string; sub: string; right?: string; tag?: string };
export type Group = { key: 'clients' | 'bookings' | 'services' | 'sales'; label: string; hits: Hit[]; more: boolean };

export type Query = {
  /** Everything typed, tidied: lower case, one space between words, and nothing in it that means something to the database's filters. */
  text: string; words: string[];
  /** The number to look for in phone numbers, without the 0 or +64 in front, or ''. */
  phone: string;
  /** A booking number ("B-1048", "#1048", "1048"), or null. */
  ref: number | null;
};

export const MIN_CHARS = 2;

export function readQuery(q: string): Query | null {
  const text = q.slice(0, 80).toLowerCase().replace(/[%_*,()"\\:]/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length < MIN_CHARS) return null;
  const digits = text.replace(/\D/g, '');
  const phone = digits.length >= 3 && /^[\d\s+.-]+$/.test(text) ? digits.replace(/^(64|0)/, '') || digits : '';
  const r = refDigits(text.replace(/\s/g, ''));
  return { text, words: text.split(' '), phone, ref: /^\d{1,9}$/.test(r) ? Number(r) : null };
}

/** Every word is somewhere in the text. */
export const hasAll = (hay: string, words: string[]) => { const h = hay.toLowerCase(); return words.every((w) => h.includes(w)); };

/** Names that start with what was typed come first, then names with a word that starts with it, then the rest; each in name order. */
export function byName<T extends { name: string }>(list: T[], text: string): T[] {
  const rank = (n: string) => { const s = n.toLowerCase(); return s.startsWith(text) ? 0 : s.split(/[\s'-]+/).some((w) => w.startsWith(text)) ? 1 : 2; };
  return [...list].sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
}

/** What is coming up first (soonest on top), then what has been (latest on top). */
export function byWhen<T extends { starts_at: string }>(list: T[], now: number): T[] {
  const t = (x: T) => new Date(x.starts_at).getTime();
  return [...list].sort((a, b) => { const x = t(a) >= now, y = t(b) >= now; return x !== y ? (x ? -1 : 1) : x ? t(a) - t(b) : t(b) - t(a); });
}

/** The same row found two ways is listed once. */
export const once = <T extends { id: string }>(list: T[]): T[] => [...new Map(list.map((x) => [x.id, x])).values()];
