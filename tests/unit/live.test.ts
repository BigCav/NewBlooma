import { describe, expect, it } from 'vitest';
import { affects, newsText, newsToast, settlePending, withPending, type News } from '@/lib/live';

const n = (o: Partial<News>): News => ({ type: 'booking', who: 'Mia', when: 'Fri 18 Dec at 2:30pm', staff: 'Luna', moved: false, href: '/calendar?d=2026-12-18&b=1', ...o });

describe('live updates', () => {
  it('loads a page again only for changes it shows', () => {
    expect(affects('/calendar', 'bookings')).toBe(true);
    expect(affects('/calendar', 'waitlist_entries')).toBe(false);
    expect(affects('/calendar/new', 'bookings')).toBe(false);
    expect(affects('/waitlist', 'waitlist_entries')).toBe(true);
    expect(affects('/sales', 'sales')).toBe(false); // a till in the middle of a payment is left alone
    expect(affects('/sales', 'inbox_items')).toBe(true); // the unread count
  });
  it('says what happened in one line', () => {
    expect(newsText(n({}))).toBe('New booking: Mia, Fri 18 Dec at 2:30pm with Luna');
    expect(newsText(n({ type: 'request', when: 'today at 4:00pm' }))).toBe('New request: Mia, today at 4:00pm with Luna');
    expect(newsText(n({ type: 'cancellation' }))).toBe('Mia cancelled Fri 18 Dec at 2:30pm');
    expect(newsText(n({ type: 'reschedule', moved: true }))).toBe('Mia moved to Fri 18 Dec at 2:30pm');
    expect(newsText(n({ type: 'reschedule' }))).toBe('Mia wants to move an appointment');
    expect(newsText(n({ type: 'message', when: '', staff: '' }))).toBe('New message from Mia');
  });
  it('joins several into one and opens the right place', () => {
    expect(newsToast([])).toBe(null);
    expect(newsToast([n({})])?.href).toBe('/calendar?d=2026-12-18&b=1');
    expect(newsToast([n({}), n({ type: 'request' })])).toEqual({ text: '2 new bookings', href: '/inbox' });
    expect(newsToast([n({}), n({ type: 'message' })])?.text).toBe('2 new things in your inbox');
  });
});

describe('a status that was just clicked', () => {
  const list = [{ id: 'a', status: 'confirmed' }, { id: 'b', status: 'pending' }];
  it('shows at once and takes a cancelled one away', () => {
    expect(withPending(list, {})).toBe(list);
    expect(withPending(list, { a: { to: 'checked_in', saved: false, seq: 1 } })[0].status).toBe('checked_in');
    expect(withPending(list, { a: { to: 'cancelled', saved: false, seq: 1 } }).map((x) => x.id)).toEqual(['b']);
  });
  it('stays until it is saved and the page agrees', () => {
    const waiting = { a: { to: 'confirmed', saved: false, seq: 1 } };
    expect(settlePending(list, waiting)).toBe(waiting); // agrees, but a second click may still be on its way
    const saved = { a: { to: 'checked_in', saved: true, seq: 1 } };
    expect(settlePending(list, saved)).toBe(saved);
    expect(settlePending([{ id: 'a', status: 'checked_in' }], saved)).toEqual({});
    expect(settlePending([], saved)).toEqual({});
  });
});
