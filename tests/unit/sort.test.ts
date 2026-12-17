import { describe, expect, it } from 'vitest';
import { nextSort, sortRows, sortWords } from '@/lib/sort';

const rows = [{ n: 'Zoe', v: 2 }, { n: 'ana', v: null }, { n: 'Bea', v: 10 }, { n: 'Tāne', v: 2 }];
const names = (r: { n: string }[]) => r.map((x) => x.n);

describe('sorting a list by a column', () => {
  it('reads names the way people do, whatever the capitals or macrons', () => { expect(names(sortRows(rows, (r) => r.n, false))).toEqual(['ana', 'Bea', 'Tāne', 'Zoe']); });
  it('sorts amounts as numbers, keeps equal ones in their usual order, and empty ones last both ways', () => {
    expect(names(sortRows(rows, (r) => r.v, true))).toEqual(['Bea', 'Zoe', 'Tāne', 'ana']);
    expect(names(sortRows(rows, (r) => r.v, false))).toEqual(['Zoe', 'Tāne', 'Bea', 'ana']);
  });
  it('leaves the list it was given alone', () => { const before = [...rows]; sortRows(rows, (r) => r.n, true); expect(rows).toEqual(before); });
  it('goes most useful first, then the other way, then back to the usual order', () => {
    const a = nextSort(null, 'total', 'number'); expect(a).toEqual({ id: 'total', down: true }); expect(sortWords('number', a!.down)).toBe('highest first');
    const b = nextSort(a, 'total', 'number'); expect(b).toEqual({ id: 'total', down: false });
    expect(nextSort(b, 'total', 'number')).toBeNull();
    expect(nextSort(b, 'client', 'text')).toEqual({ id: 'client', down: false });
  });
});
