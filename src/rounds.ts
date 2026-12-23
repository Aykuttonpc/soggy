import { covered, type Dirt, type Side, type Things } from './room.ts';

export const ROUND_S = 20;
export const CAT_WAKES = 8;

export type Muck = 'mud' | 'berry' | 'paint' | 'slime';
export type Goal =
  | { kind: 'mess'; need: number }
  | { kind: 'cake'; need: number }
  | { kind: 'side'; side: Side; need: number }
  | { kind: 'blast'; need: number };
export type Round = { goal: Goal; muck: Muck; cake: -1 | 0 | 1; cat: -1 | 0 | 1; quiet: boolean };
export type Tally = { dirt: Dirt; cake: number; cat: number; blasts: number };

const ROUNDS: Round[] = [
  { goal: { kind: 'mess', need: 40 }, muck: 'mud', cake: 0, cat: 0, quiet: false },
  { goal: { kind: 'cake', need: 15 }, muck: 'mud', cake: -1, cat: 0, quiet: false },
  { goal: { kind: 'blast', need: 3 }, muck: 'berry', cake: 1, cat: 0, quiet: false },
  { goal: { kind: 'cake', need: 18 }, muck: 'mud', cake: -1, cat: -1, quiet: true },
  { goal: { kind: 'side', side: 'left', need: 50 }, muck: 'paint', cake: 0, cat: -1, quiet: true },
  { goal: { kind: 'mess', need: 60 }, muck: 'slime', cake: 1, cat: 0, quiet: false },
  { goal: { kind: 'side', side: 'right', need: 55 }, muck: 'berry', cake: 0, cat: 1, quiet: true },
  { goal: { kind: 'cake', need: 28 }, muck: 'paint', cake: 1, cat: 1, quiet: true },
  { goal: { kind: 'blast', need: 4 }, muck: 'slime', cake: -1, cat: 0, quiet: false },
  { goal: { kind: 'mess', need: 70 }, muck: 'mud', cake: -1, cat: 0, quiet: false },
];
export const roundOf = (n: number): Round => ROUNDS[n % ROUNDS.length];

export const thingsOf = (r: Round): Things => ({
  ...(r.cake && { cake: { x: r.cake * 1.08, y: 1.25, z: -0.35, r: 0.36 } }),
  ...(r.cat && { cat: { x: r.cat * 1.05, y: 0.24, z: 0.3, r: 0.3 } }),
});

const WALL: Record<Side, string> = { back: 'back wall', left: 'left wall', right: 'right wall', floor: 'floor' };
export function wording(r: Round): string {
  const g = r.goal;
  const what = g.kind === 'mess' ? `Cover ${g.need}% of the room` : g.kind === 'cake' ? `Hit the cake ${g.need} times` : g.kind === 'side' ? `Cover ${g.need}% of the ${WALL[g.side]}` : `Set off ${g.need} mega shakes`;
  return r.quiet ? `${what}\nbut don't wake the cat!` : what;
}

export const reached = (r: Round, t: Tally): number =>
  r.goal.kind === 'mess' ? Math.round(covered(t.dirt) * 100) : r.goal.kind === 'cake' ? t.cake : r.goal.kind === 'side' ? Math.round(covered(t.dirt, r.goal.side) * 100) : t.blasts;
export const woke = (r: Round, t: Tally) => r.quiet && t.cat >= CAT_WAKES;
export const passed = (r: Round, t: Tally) => reached(r, t) >= r.goal.need && !woke(r, t);
