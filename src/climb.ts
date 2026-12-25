/** A badge has a few steps. The save only remembers how many of them were collected. */
export type Badge<S> = { id: string; name: string; what: (n: number) => string; at: readonly number[]; of: (s: S) => number };
type Has = { badges: Record<string, number> };
export type Step = { tier: number; all: boolean; need: number; have: number; part: number; ready: boolean };
export function stepOf<S extends Has>(s: S, b: Badge<S>): Step {
  const tier = Math.min(s.badges[b.id] ?? 0, b.at.length), all = tier >= b.at.length, need = b.at[Math.min(tier, b.at.length - 1)], got = b.of(s), have = Math.min(need, got);
  return { tier, all, need, have, part: all ? 1 : have / need, ready: !all && got >= need };
}
export const waiting = <S extends Has>(s: S, list: readonly Badge<S>[]) => list.filter((b) => stepOf(s, b).ready).length;
export const claim = <S extends Has>(s: S, b: Badge<S>): S => { const n = stepOf(s, b); return n.ready ? { ...s, badges: { ...s.badges, [b.id]: n.tier + 1 } } : s; };
/** The unfinished step the player is nearest to, so there is always something almost done. */
export function closest<S extends Has>(s: S, list: readonly Badge<S>[]) {
  let top: { badge: Badge<S>; step: Step } | null = null;
  for (const badge of list) { const step = stepOf(s, badge); if (!step.all && !step.ready && step.have > 0 && (!top || step.part > top.step.part)) top = { badge, step }; }
  return top;
}
