/** Long goals over everything the player ever did. Pay grows with the salon, so a late badge is still worth taking. */
import { claim, closest, stepOf, waiting, type Badge } from './climb.ts';
import { GUESTS } from './daily.ts';
import { income, type Wallet } from './shop.ts';

export const BADGES: Badge<Wallet>[] = [
  { id: 'rooms', name: 'Room Wrecker', what: (n) => `Beat ${n} rooms`, at: [10, 50, 200], of: (w) => Math.max(w.rooms, w.totals.rooms) },
  { id: 'blast', name: 'Mega Shaker', what: (n) => `Set off ${n} mega shakes`, at: [15, 100, 400], of: (w) => w.totals.blast },
  { id: 'washed', name: 'Scrub Hero', what: (n) => `Wash ${n} dogs by hand`, at: [50, 300, 1500], of: (w) => w.totals.washed },
  { id: 'combo', name: 'Fast Hands', what: (n) => `Reach a x${n} wash combo`, at: [15, 30, 60], of: (w) => w.totals.combo },
  { id: 'runs', name: 'Mud Runner', what: (n) => `Finish ${n} mud runs`, at: [5, 25, 100], of: (w) => w.totals.runs },
  { id: 'bones', name: 'Bone Digger', what: (n) => `Grab ${n} run bones`, at: [60, 300, 1200], of: (w) => w.totals.bones },
  { id: 'friends', name: 'Best Friend', what: (n) => `Make ${n} dog friends`, at: [2, 5, GUESTS.length], of: (w) => w.friends.length },
  { id: 'days', name: 'Soggy Habit', what: (n) => `Play ${n} days in a row`, at: [3, 7, 30], of: (w) => Math.max(w.streak.days, w.totals.days) },
];

export const badgePay = (tier: number, rate: number) => Math.max([60, 180, 500][tier], Math.round(rate * [4, 10, 25][tier]));
export type Row = { id: string; name: string; text: string; have: number; need: number; part: number; ready: boolean; all: boolean; tier: number; pay: number };
const rowOf = (w: Wallet, b: Badge<Wallet>): Row => {
  const n = stepOf(w, b);
  return { id: b.id, name: b.name, text: b.what(n.need), have: n.have, need: n.need, part: n.part, ready: n.ready, all: n.all, tier: n.tier, pay: n.all ? 0 : badgePay(n.tier, income(w)) };
};
export const rowsOf = (w: Wallet) => BADGES.map((b) => rowOf(w, b));
export const readyIn = (w: Wallet) => waiting(w, BADGES);
/** A badge that can be taken comes first, then the one with the least left to do. */
export function nearOf(w: Wallet): Row | null {
  const b = BADGES.find((x) => stepOf(w, x).ready) ?? closest(w, BADGES)?.badge;
  return b ? rowOf(w, b) : null;
}
export function takeBadge(w: Wallet, id: string): { wallet: Wallet; row: Row } | null {
  const b = BADGES.find((x) => x.id === id);
  if (!b) return null;
  const row = rowOf(w, b), got = claim(w, b);
  return got === w ? null : { wallet: { ...got, treats: got.treats + row.pay }, row };
}
