import { describe, expect, it } from 'vitest';
import { busyParts, firstFree, gapProblem, gapsOf, handsOn, parseGaps, resizeLines, startTimes } from '@/lib/gaps';

const colour = { id: 'a', dur: 120, gapAfter: 45, gap: 30 }, cut = { id: 'b', dur: 45 };
describe('processing time', () => {
  it('reads what the database sends', () => {
    expect(parseGaps('{[45,75),[130,150)}')).toEqual([[45, 75], [130, 150]]);
    expect(parseGaps('{}')).toEqual([]); expect(parseGaps(null)).toEqual([]);
  });
  it('puts services with a wait first, whatever order they were picked in', () => {
    expect(gapsOf([cut, colour])).toEqual([[45, 75]]);
    expect(gapsOf([{ id: 'c', dur: 60, gapAfter: 20, gap: 20 }, cut, colour])).toEqual([[45, 75], [140, 160]]);
    expect(gapsOf([cut])).toEqual([]);
  });
  it('splits a visit into the parts someone is needed for', () => {
    expect(busyParts(600, 720, [[45, 75]])).toEqual([{ s: 600, e: 645 }, { s: 675, e: 720 }]);
    expect(busyParts(600, 720)).toEqual([{ s: 600, e: 720 }]);
    expect(busyParts(600, 700, [[10, 20], [20, 30]])).toEqual([{ s: 600, e: 610 }, { s: 630, e: 700 }]);
    expect(handsOn(600, 720, [[45, 75]])).toBe(90);
  });
  // The same steps as supabase/tests/27_processing_time.sql
  it('keeps the wait while stretching and shortens it last', () => {
    expect(gapsOf(resizeLines([colour], 150))).toEqual([[45, 75]]);
    expect(gapsOf(resizeLines([colour], 70))).toEqual([[45, 65]]);
    expect(gapsOf(resizeLines([colour], 50))).toEqual([]);
    expect(gapsOf(resizeLines([colour, cut], 110))).toEqual([[45, 60]]);
    expect(resizeLines([colour, cut], 110).reduce((a, l) => a + l.dur, 0)).toBe(110);
    expect(colour.dur).toBe(120);
  });
  it('offers the start of a wait as a time, and finds the next opening in one', () => {
    expect(startTimes(540, 660, [{ s: 590, e: 620 }])).toEqual([540, 570, 590, 600, 630]);
    expect(firstFree([busyParts(540, 720, [[50, 80]])], 540, 720, [{ s: 590, e: 620 }])).toBe(590);
    expect(firstFree([[{ s: 540, e: 720 }]], 540, 720, [])).toBeUndefined();
  });
  it('explains what is wrong with a wait', () => {
    expect(gapProblem(120, 45, 30)).toBe('');
    expect(gapProblem(120, 60, 55)).toBe('');
    expect(gapProblem(120, 60, 60)).toContain('no time to finish');
    expect(gapProblem(120, 0, 30)).toContain('before it'); expect(gapProblem(120, 30, 0)).toContain('Processing needs');
    expect(gapProblem(120, 0, 0)).toContain('Enter how long');
  });
});
