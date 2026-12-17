// Live updates, the parts with no screen in them: which pages care about which kind of change, what the message on screen says, and how a
// status that was just clicked is shown until the server has caught up. The database sends the signals (migration live_updates).

/** What a signal carries: the kind of thing that changed and, for something new in the inbox, its id. Never any details. */
export type LiveSignal = { t: string; n?: string };

const PAGES: [RegExp, readonly string[]][] = [
  [/^\/calendar\/?$/, ['bookings', 'staff_blocks', 'closed_periods', 'sales', 'form_submissions']],
  [/^\/inbox/, ['inbox_items', 'inbox_messages', 'bookings']],
  [/^\/waitlist/, ['waitlist_entries']],
];
/** Whether the page has to be loaded again after a change of this kind. The unread count sits on every page. */
export const affects = (path: string, kind: string) => kind === 'inbox_items' || PAGES.some(([re, kinds]) => re.test(path) && kinds.includes(kind));

export type News = { type: string; who: string; when: string; staff: string; moved: boolean; href: string };
/** One line about something a client just did. */
export function newsText(x: Omit<News, 'href'>) {
  const at = x.when ? ', ' + x.when + (x.staff ? ' with ' + x.staff : '') : '';
  if (x.type === 'booking') return 'New booking: ' + x.who + at;
  if (x.type === 'request') return 'New request: ' + x.who + at;
  if (x.type === 'cancellation') return x.who + ' cancelled' + (x.when ? ' ' + x.when : '');
  if (x.type === 'reschedule') return x.moved ? x.who + ' moved to ' + (x.when || 'a new time') : x.who + ' wants to move an appointment';
  return 'New message from ' + x.who;
}
/** Several things at once become one line that opens the inbox. */
export function newsToast(list: News[]): { text: string; href: string } | null {
  if (!list.length) return null;
  if (list.length === 1) return { text: newsText(list[0]), href: list[0].href };
  return { text: list.every((x) => x.type === 'booking' || x.type === 'request') ? `${list.length} new bookings` : `${list.length} new things in your inbox`, href: '/inbox' };
}

/* ---------- a status shown the moment it is clicked ---------- */
export type Pending<S> = { to: S; /** The server has said yes; waiting for the page's own copy to say the same. */ saved: boolean; seq: number };
/** The list as it should look now: clicked statuses in place, and anything on its way out already gone. */
export function withPending<S extends string, B extends { id: string; status: S }>(list: B[], over: Record<string, Pending<string>>, gone: readonly string[] = ['cancelled', 'no_show']): B[] {
  if (!Object.keys(over).length) return list;
  return list.map((b) => (over[b.id] ? { ...b, status: over[b.id].to as S } : b)).filter((b) => !(over[b.id] && gone.includes(b.status)));
}
/** Drops the ones the page has caught up with (it says the same, or the appointment has left the page). Returns the same object when nothing changed. */
export function settlePending(list: { id: string; status: string }[], over: Record<string, Pending<string>>) {
  const keep = Object.entries(over).filter(([id, p]) => { if (!p.saved) return true; const b = list.find((x) => x.id === id); return !!b && b.status !== p.to; });
  return keep.length === Object.keys(over).length ? over : Object.fromEntries(keep);
}
