/** Three small jobs are always open. */
export type Count = 'rooms' | 'mess' | 'blast' | 'cake' | 'daily' | 'runs' | 'bones' | 'mud' | 'washed' | 'combo' | 'grow';
export type Tally = Partial<Record<Count, number>>;
export type Totals = Record<Count | 'days', number>;
export const noTotals = (): Totals => ({ rooms: 0, mess: 0, blast: 0, cake: 0, daily: 0, runs: 0, bones: 0, mud: 0, washed: 0, combo: 0, grow: 0, days: 0 });
const RECORDS = ['mess', 'mud', 'combo', 'days'];
export function addUp(t: Totals, what: Partial<Totals>): Totals {
  const out = { ...t };
  for (const [k, n] of Object.entries(what) as [Count | 'days', number][]) out[k] = RECORDS.includes(k) ? Math.max(out[k], n) : out[k] + n;
  return out;
}

/** `once` has to happen in a single go; everything else adds up over days. `top` is the most it can ever ask for. */
type Task = { of: Count; n: number; once?: boolean; top?: number; text: (n: number) => string };
export const TASKS: Task[] = [
  { of: 'blast', n: 5, text: (n) => `Set off ${n} mega shakes` },
  { of: 'rooms', n: 2, text: (n) => `Beat ${n} rooms` },
  { of: 'washed', n: 10, text: (n) => `Wash ${n} dogs by hand` },
  { of: 'bones', n: 20, text: (n) => `Grab ${n} bones in the mud run` },
  { of: 'daily', n: 1, text: (n) => (n > 1 ? `Shake ${n} dogs of the day` : 'Shake the dog of the day') },
  { of: 'grow', n: 5, text: (n) => `Upgrade the salon ${n} times` },
  { of: 'mess', n: 55, once: true, top: 75, text: (n) => `Cover ${n}% of one room` },
  { of: 'cake', n: 40, text: (n) => `Hit the cake ${n} times` },
  { of: 'mud', n: 70, once: true, top: 95, text: (n) => `Finish a run ${n}% muddy` },
  { of: 'combo', n: 15, once: true, top: 40, text: (n) => `Reach a x${n} wash combo` },
  { of: 'runs', n: 3, text: (n) => `Finish ${n} mud runs` },
];

/** `k` counts through the list, and every full round of it asks for half as much again. */
export type Open = { k: number; at: number };
export const FIRST_TASKS: Open[] = [{ k: 0, at: 0 }, { k: 1, at: 0 }, { k: 2, at: 0 }];
const round = (k: number) => Math.min(4, Math.floor(k / TASKS.length));
export const taskOf = (k: number) => TASKS[k % TASKS.length];
export const wantOf = (k: number) => { const t = taskOf(k); return Math.min(t.top ?? Infinity, Math.ceil(t.n * (1 + 0.5 * round(k)))); };
/** `rate` is what the salon makes in a minute, so a job stays worth doing. */
export const payOf = (k: number, rate: number) => Math.max(40 + 20 * round(k), Math.round(rate * 3));
export const sayOf = (k: number) => taskOf(k).text(wantOf(k));

/** Adds what just happened to the open tasks. A finished one pays and makes room for the next in line. */
export function progress(open: Open[], next: number, t: Tally): { open: Open[]; next: number; done: number[] } {
  const done: number[] = [];
  const now = open.map((o) => {
    const { of, once } = taskOf(o.k), got = t[of] ?? 0, at = Math.min(wantOf(o.k), once ? Math.max(o.at, got) : o.at + got);
    if (at < wantOf(o.k)) return { k: o.k, at };
    done.push(o.k);
    return { k: next++, at: 0 };
  });
  return { open: now, next, done };
}
