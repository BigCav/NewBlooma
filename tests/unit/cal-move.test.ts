import { describe, expect, it } from 'vitest';
import { moveProblem, slotAt, slotFree, snapDown, snapTo, workWindow, type Movable, type MoveWorld } from '@/lib/cal-move';

const D = '2026-12-17', T = '2026-12-18';
const b: Movable = { id: 'b1', client: 'Cav', staffId: 'luna', dayYmd: D, start: 780, end: 900, serviceIds: ['cut', 'spikes'], hasSale: false, live: false };
const w: MoveWorld = {
  today: D, now: 760,
  window: (s, d) => (s === 'off' || d === '2026-12-19' ? null : [540, 1020]),
  busy: [{ ...b, who: 'Cav' }, { id: 'b2', who: 'Mia', staffId: 'sarah', dayYmd: D, start: 840, end: 900 }, { id: 'k1', who: 'Lunch', staffId: 'luna', dayYmd: D, start: 960, end: 1020 }],
  offers: (id, s) => !(id === 'spikes' && s === 'tom'), serviceName: (id) => id, staff: (id) => id[0].toUpperCase() + id.slice(1),
};
const to = (o: Partial<Movable>) => ({ staffId: b.staffId, dayYmd: b.dayYmd, start: b.start, end: b.end, ...o });

describe('moving an appointment', () => {
  it('allows a free time, another team member and another day', () => {
    expect(moveProblem(b, to({ start: 795, end: 915 }), w)).toBe('');
    expect(moveProblem(b, to({ staffId: 'sarah', start: 900, end: 1020 }), w)).toBe('');
    expect(moveProblem(b, to({ dayYmd: T }), w)).toBe('');
  });
  it('may overlap its own old time but not anyone else', () => {
    expect(moveProblem(b, to({ start: 825, end: 945 }), w)).toBe('');
    expect(moveProblem(b, to({ staffId: 'sarah' }), w)).toBe('Sarah has Mia at 2:00pm');
    expect(moveProblem(b, to({ end: 975 }), w)).toBe('Luna has Lunch at 4:00pm');
  });
  it('touching another appointment is fine', () => { expect(moveProblem(b, to({ end: 960 }), w)).toBe(''); });
  it('keeps to working hours', () => {
    expect(moveProblem(b, to({ dayYmd: T, start: 525, end: 645 }), w)).toBe('Luna starts at 9:00am');
    expect(moveProblem(b, to({ dayYmd: T, start: 945, end: 1065 }), w)).toBe('Luna finishes at 5:00pm');
    expect(moveProblem(b, to({ staffId: 'off' }), w)).toBe("Off isn't working that day");
    expect(moveProblem(b, to({ dayYmd: '2026-12-19' }), w)).toBe("Luna isn't working that day");
  });
  it('needs the team member to offer every service', () => { expect(moveProblem(b, to({ staffId: 'tom' }), w)).toBe("Tom doesn't offer spikes"); });
  it('stays with its team member once there is a sale, but can still change time', () => {
    const s = { ...b, hasSale: true };
    expect(moveProblem(s, to({ staffId: 'sarah', start: 900, end: 1020 }), w)).toContain('already has a sale');
    expect(moveProblem(s, to({ start: 795, end: 915 }), w)).toBe('');
  });
  it('does not go into the past, but one that has started can be stretched or handed over', () => {
    expect(moveProblem(b, to({ start: 720, end: 840 }), w)).toBe('That time has already passed');
    expect(moveProblem(b, to({ dayYmd: '2026-12-16' }), w)).toBe('That day has already passed');
    expect(moveProblem({ ...b, dayYmd: T, start: 600, end: 720 }, to({ start: 600, end: 720 }), w)).toBe('That time has already passed'); // tomorrow at 10 to today at 10
    const late = { ...w, now: 840, busy: [] };
    expect(moveProblem({ ...b, live: true }, to({ end: 930 }), late)).toBe('');
    expect(moveProblem({ ...b, live: true }, to({ staffId: 'sarah' }), late)).toBe('');
    expect(moveProblem({ ...b, live: true }, to({ dayYmd: T }), late)).toBe('Cav is already checked in');
  });
});

describe('clicking an empty time', () => {
  it('only offers times that can be booked', () => {
    expect(slotFree('luna', D, 900, w)).toBe(true);
    expect(slotFree('luna', D, 885, w)).toBe(false);  // Cav is there
    expect(slotFree('luna', D, 750, w)).toBe(false);  // over
    expect(slotFree('luna', D, 1005, w)).toBe(false); // lunch
    expect(slotFree('sarah', D, 1005, w)).toBe(true);
    expect(slotFree('sarah', D, 1020, w)).toBe(false); // after work
    expect(slotFree('off', T, 600, w)).toBe(false);
    expect(slotFree('luna', '2026-12-16', 600, w)).toBe(false);
  });
});

it('snaps to a quarter of an hour', () => { expect([snapTo(787), snapTo(788), snapDown(794)]).toEqual([780, 795, 780]); });
it('works out when someone can be booked', () => {
  const h = { open: true, from: 540, to: 1020 };
  expect(workWindow(h, [600, 1080])).toEqual([600, 1020]);
  expect(workWindow(h, null)).toBeNull();
  expect(workWindow({ ...h, open: false }, [600, 1080])).toBeNull();
  expect(workWindow(h, [1020, 1100])).toBeNull();
});

describe('a wait in the middle of a visit', () => {
  const colour = { id: 'b3', who: 'Mia', staffId: 'luna', dayYmd: T, start: 600, end: 720, gaps: [[50, 80]] as [number, number][] }; // wait from 10:50 to 11:20
  const world = { ...w, busy: [colour] };
  it('takes a short appointment, not a long one or one that starts too soon', () => {
    const cut = { ...b, start: 900, end: 930 };
    expect(moveProblem(cut, to({ dayYmd: T, start: 650, end: 680 }), world)).toBe('');
    expect(moveProblem(cut, to({ dayYmd: T, start: 645, end: 675 }), world)).toBe('Luna has Mia at 10:00am');
    expect(moveProblem(cut, to({ dayYmd: T, start: 650, end: 695 }), world)).toBe('Luna has Mia at 10:00am');
  });
  it('can be dropped around someone else', () => {
    const small = { ...w, busy: [{ id: 'b4', who: 'Jo', staffId: 'luna', dayYmd: T, start: 650, end: 680 }] };
    expect(moveProblem({ ...b, gaps: colour.gaps }, to({ dayYmd: T, start: 600, end: 720, gaps: colour.gaps }), small)).toBe('');
    expect(moveProblem(b, to({ dayYmd: T, start: 600, end: 720 }), small)).toBe('Luna has Jo at 10:50am');
  });
  it('offers the moment the wait begins when it is not on a quarter hour', () => {
    expect(slotAt('luna', T, 652, world)).toBe(650);
    expect(slotAt('luna', T, 648, world)).toBe(null);
    expect(slotAt('luna', T, 661, world)).toBe(660);
    expect(slotAt('luna', T, 679, world)).toBe(null); // only five minutes left
    expect(slotAt('luna', T, 733, world)).toBe(720);
  });
});
