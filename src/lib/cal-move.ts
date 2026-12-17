// Moving and stretching an appointment on the desktop calendar: what the pointer lands on, and whether the appointment may go there.
// Pure, so it can be tested. The server checks everything again before it saves (placeBooking in the calendar's actions).
import { clock12 } from './display';
import { busyParts, hit, waitsOf, type Gap } from './gaps';

/** Everything on the calendar snaps to a quarter of an hour. */
export const SNAP = 15;
export const snapTo = (min: number) => Math.round(min / SNAP) * SNAP;
export const snapDown = (min: number) => Math.floor(min / SNAP) * SNAP;

/** Each team member's week, Monday first: from and to in minutes, or null for a day off. */
export type Shifts = Record<string, ([number, number] | null)[]>;

/** The hours someone can be booked on a day: the salon's hours and their own shift, whichever is shorter. Null when there are none. */
export function workWindow(open: { open: boolean; from: number; to: number } | undefined, shift: [number, number] | null | undefined): [number, number] | null {
  if (!open?.open || !shift) return null;
  const from = Math.max(open.from, shift[0]), to = Math.min(open.to, shift[1]);
  return to > from ? [from, to] : null;
}

/** `gaps`: the waits in it, when someone else can be there. */
export type Place = { staffId: string; dayYmd: string; start: number; end: number; gaps?: Gap[] };
export type Movable = Place & { id: string; client: string; serviceIds: string[]; hasSale: boolean; live: boolean };
export type MoveWorld = {
  today: string; now: number;
  window: (staffId: string, ymd: string) => [number, number] | null;
  busy: (Place & { id: string; who: string })[];
  offers: (serviceId: string, staffId: string) => boolean;
  serviceName: (id: string) => string;
  staff: (id: string) => string;
};

export const samePlace = (a: Place, b: Place) => a.staffId === b.staffId && a.dayYmd === b.dayYmd && a.start === b.start && a.end === b.end;
export const clashes = (a: Place, b: Place) => a.staffId === b.staffId && a.dayYmd === b.dayYmd && a.start < b.end && b.start < a.end && !!hit(busyParts(a.start, a.end, a.gaps), busyParts(b.start, b.end, b.gaps));

/** Why an appointment cannot go to a place, in words for the person holding it, or '' when it can. */
export function moveProblem(b: Movable, to: Place, w: MoveWorld): string {
  const who = w.staff(to.staffId), newTime = to.start !== b.start || to.dayYmd !== b.dayYmd;
  if (b.live && to.dayYmd !== b.dayYmd) return b.client + ' is already checked in';
  if (to.staffId !== b.staffId) {
    if (b.hasSale) return 'This already has a sale, so it stays with ' + w.staff(b.staffId);
    const no = b.serviceIds.find((id) => !w.offers(id, to.staffId));
    if (no) return who + " doesn't offer " + w.serviceName(no);
  }
  const win = w.window(to.staffId, to.dayYmd);
  if (!win) return who + " isn't working that day";
  if (to.dayYmd < w.today) return 'That day has already passed';
  // A quarter of an hour of grace, as on the server: someone can still be put in the slot that has just begun.
  if (newTime && to.dayYmd === w.today && to.start + SNAP <= w.now) return 'That time has already passed';
  if (to.start < win[0]) return who + ' starts at ' + clock12(win[0]);
  if (to.end > win[1]) return who + ' finishes at ' + clock12(win[1]);
  const other = w.busy.find((x) => x.id !== b.id && clashes(to, x));
  return other ? who + ' has ' + other.who + ' at ' + clock12(other.start) : '';
}

/** Whether a new appointment can start at a time: someone is working then, it is not over, and nothing is already there. */
export function slotFree(staffId: string, dayYmd: string, start: number, w: Pick<MoveWorld, 'today' | 'now' | 'window' | 'busy'>): boolean {
  if (dayYmd < w.today || (dayYmd === w.today && start < w.now)) return false;
  const win = w.window(staffId, dayYmd);
  if (!win || start < win[0] || start + SNAP > win[1]) return false;
  const p = { staffId, dayYmd, start, end: start + SNAP };
  return !w.busy.some((x) => clashes(p, x));
}

/** The time to offer where someone points at an empty part of the calendar: the quarter hour, or the moment a wait begins if that comes later. */
export function slotAt(staffId: string, dayYmd: string, min: number, w: Pick<MoveWorld, 'today' | 'now' | 'window' | 'busy'>): number | null {
  const q = snapDown(min);
  if (slotFree(staffId, dayYmd, q, w)) return q;
  const wait = w.busy.filter((x) => x.staffId === staffId && x.dayYmd === dayYmd).flatMap((x) => waitsOf(x.start, x.gaps)).find((g) => g.s > q && g.s <= min && min < g.e);
  return wait && slotFree(staffId, dayYmd, wait.s, w) ? wait.s : null;
}
