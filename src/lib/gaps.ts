// Processing time: the wait in the middle of a visit (a colour developing) when the client stays but the team member is free for someone else.
// Pure, safe for client and server. The database keeps the same rules (booking_gaps, booking_busy and move_booking in the migration of 18 December 2026).

/** A stretch of a day in minutes: from, until. */
export type Part = { s: number; e: number };
/** A wait, in minutes from the start of the visit. */
export type Gap = [number, number];
export type GapLine = { id: string; dur: number; gapAfter?: number; gap?: number };

/** The shortest work before and after a wait, and the shortest wait. */
export const GAP_MIN = 5;

/** The database's way of writing waits: "{[45,75),[130,150)}". */
export const parseGaps = (t: string | null | undefined): Gap[] => [...(t ?? '').matchAll(/\[(\d+),(\d+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);

/** The waits of a visit made of these services. Services with a wait go first, the longest of them first, then the rest. */
export function gapsOf(lines: GapLine[]): Gap[] {
  const has = (l: GapLine) => ((l.gap ?? 0) > 0 ? 1 : 0);
  let at = 0; const out: Gap[] = [];
  for (const l of [...lines].sort((a, b) => has(b) - has(a) || b.dur - a.dur || (a.id < b.id ? -1 : 1))) {
    if (l.gap) out.push([at + (l.gapAfter ?? 0), at + (l.gapAfter ?? 0) + l.gap]);
    at += l.dur;
  }
  return out;
}

/** The services of a visit after it is made longer or shorter: extra time goes on the longest, a cut comes off its finish first and then off its wait. */
export function resizeLines(lines: GapLine[], mins: number): GapLine[] {
  const out = [...lines].sort((a, b) => b.dur - a.dur || (a.id < b.id ? -1 : 1)).map((l) => ({ ...l }));
  let left = mins - out.reduce((a, l) => a + l.dur, 0);
  if (!out.length || !left) return out;
  if (left > 0) { out[0].dur += left; return out; }
  for (const l of out) { const cut = Math.min(-left, l.dur - 1); l.dur -= cut; left += cut; if (left >= 0) break; }
  for (const l of out) if (l.gap && (l.gapAfter ?? 0) + l.gap + GAP_MIN > l.dur) {
    const room = l.dur - (l.gapAfter ?? 0);
    if (room >= 2 * GAP_MIN) l.gap = room - GAP_MIN; else { l.gap = 0; l.gapAfter = 0; }
  }
  return out;
}

/** When the team member is needed: the visit without its waits. */
export function busyParts(start: number, end: number, gaps?: Gap[] | null): Part[] {
  const out: Part[] = []; let at = start;
  for (const [a, b] of [...(gaps ?? [])].sort((x, y) => x[0] - y[0])) { if (start + a > at) out.push({ s: at, e: Math.min(end, start + a) }); at = Math.max(at, start + b); }
  if (at < end) out.push({ s: at, e: end });
  return out;
}
export const waitsOf = (start: number, gaps?: Gap[] | null): Part[] => (gaps ?? []).map(([a, b]) => ({ s: start + a, e: start + b }));

/** The first stretch of `b` that a stretch of `a` runs into. */
export const hit = <T extends Part>(a: Part[], b: T[]): T | undefined => b.find((y) => a.some((x) => x.s < y.e && y.s < x.e));
export const handsOn = (start: number, end: number, gaps?: Gap[] | null) => busyParts(start, end, gaps).reduce((t, p) => t + p.e - p.s, 0);

/** Every half hour (or `step`) of a working day, plus the moments a wait begins, which are often in between. */
export function startTimes(from: number, to: number, waits: Part[], step = 30): number[] {
  const all = new Set<number>();
  for (let t = from; t + step <= to; t += step) all.add(t);
  for (const w of waits) if (w.s >= from && w.s < to) all.add(w.s);
  return [...all].sort((a, b) => a - b);
}

/** The first time of day anyone is free for a whole half hour. Each person is a list of when they are busy. */
export function firstFree(people: Part[][], from: number, to: number, waits: Part[], step = 30): number | undefined {
  return startTimes(from, to, waits, step).find((t) => t + step <= to && people.some((busy) => !hit([{ s: t, e: t + step }], busy)));
}

/** What is wrong with a wait someone typed for a service, or ''. */
export function gapProblem(dur: number, after: number, gap: number): string {
  if (!gap && !after) return 'Enter how long the hands-on part and the processing take.';
  if (after < GAP_MIN) return `The hands-on part before it needs at least ${GAP_MIN} minutes.`;
  if (gap < GAP_MIN) return `Processing needs at least ${GAP_MIN} minutes.`;
  if (after + gap + GAP_MIN > dur) return 'That leaves no time to finish. Use smaller numbers or a longer length.';
  return '';
}
