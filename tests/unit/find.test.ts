import { describe, expect, it } from 'vitest';
import { byName, byWhen, hasAll, once, readQuery } from '@/lib/find';

describe('reading what was typed', () => {
  it('needs two characters', () => { expect(readQuery(' m ')).toBeNull(); expect(readQuery('mi')?.words).toEqual(['mi']); });
  it('tidies spaces and capitals, and drops what the database filters would read as commands', () => {
    expect(readQuery('  Mia   EXAMPLE ')?.text).toBe('mia example');
    expect(readQuery('a%),id.eq.(b"\\*')?.text).toBe('a id.eq. b');
    expect(readQuery('%%__**')).toBeNull();
  });
  it('keeps names with an apostrophe, a hyphen or a macron', () => { expect(readQuery("O'Brien-Tāne")?.words).toEqual(["o'brien-tāne"]); });
  it('finds a phone number however it is written', () => {
    for (const p of ['021 234 567', '+64 21 234 567', '021-234-567', '6421234567']) expect(readQuery(p)?.phone).toBe('21234567');
    expect(readQuery('mia 021')?.phone).toBe('');
    expect(readQuery('000')?.phone).toBe('00');
  });
  it('reads a booking number with or without its letter', () => {
    for (const r of ['B-1048', 'b1048', '#1048', '1048']) expect(readQuery(r)?.ref).toBe(1048);
    expect(readQuery('mia')?.ref).toBeNull();
    expect(readQuery('02123456789')?.ref).toBeNull(); // too long for a booking number
  });
});

describe('putting matches in order', () => {
  it('needs every word somewhere', () => { expect(hasAll('Mia Example Colour Luna', ['mia', 'colour'])).toBe(true); expect(hasAll('Mia Example Haircut', ['mia', 'colour'])).toBe(false); });
  it('names that start with it, then a word that does, then the rest', () => {
    expect(byName([{ name: 'Joanna' }, { name: 'Mary Ann' }, { name: 'Ann Lee' }, { name: 'Ana' }], 'an').map((x) => x.name)).toEqual(['Ana', 'Ann Lee', 'Mary Ann', 'Joanna']);
  });
  it('the next appointment first, then the latest past one', () => {
    const at = (starts_at: string) => ({ starts_at }), now = Date.parse('2026-12-18T00:00:00Z');
    expect(byWhen([at('2026-12-01'), at('2026-12-25'), at('2026-12-19'), at('2026-12-17')], now).map((x) => x.starts_at)).toEqual(['2026-12-19', '2026-12-25', '2026-12-17', '2026-12-01']);
  });
  it('lists something found twice once', () => { expect(once([{ id: 'a' }, { id: 'b' }, { id: 'a' }])).toHaveLength(2); });
});
