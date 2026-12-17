// Putting a list in the order of one of its columns. Pure, so it can be tested on its own.
export type SortKind = 'text' | 'number' | 'date' | 'clock' | 'rank';
export type SortValue = string | number | null | undefined;
export type Sort = { id: string; down: boolean };

/** The way round that is most use on the first click: names from A, the biggest amounts, the latest dates, the earliest starts. */
export const startsDown = (k: SortKind) => k === 'number' || k === 'date';

const WORDS: Record<SortKind, [string, string]> = { text: ['A to Z', 'Z to A'], number: ['lowest first', 'highest first'], date: ['oldest first', 'newest first'], clock: ['earliest first', 'latest first'], rank: ['in order', 'in reverse order'] };
/** "highest first": said to a screen reader and shown when pointing at the heading. */
export const sortWords = (k: SortKind, down: boolean) => WORDS[k][down ? 1 : 0];

/** First click sorts, the second turns it round, the third goes back to the list's usual order. */
export const nextSort = (now: Sort | null, id: string, k: SortKind): Sort | null =>
  now?.id !== id ? { id, down: startsDown(k) } : now.down === startsDown(k) ? { id, down: !now.down } : null;

/** Rows with nothing in that column ("Not booked", "Off") stay at the bottom either way round, and equal rows keep the order they came in. */
export function sortRows<T>(rows: T[], value: (r: T) => SortValue, down: boolean): T[] {
  const none = (v: SortValue) => v === null || v === undefined || v === '';
  const cmp = (a: SortValue, b: SortValue) => typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'en-NZ', { numeric: true, sensitivity: 'base' });
  return rows.map((r, i) => ({ r, i, v: value(r) })).sort((a, b) => {
    const x = none(a.v), y = none(b.v);
    if (x || y) return x && y ? a.i - b.i : x ? 1 : -1;
    return (down ? cmp(b.v, a.v) : cmp(a.v, b.v)) || a.i - b.i;
  }).map((x) => x.r);
}
