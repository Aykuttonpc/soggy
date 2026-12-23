/** The mud run: three lanes, a dog that never stops, and a way through every row. */

export type Kind = 'puddle' | 'bone' | 'hurdle' | 'tub';
export type Lane = -1 | 0 | 1;
export type Bit = { kind: Kind; lane: Lane; z: number; y: number; gone: boolean };
export type Run = { z: number; lane: Lane; x: number; y: number; vy: number; want: number; mud: number; bones: number; trip: number; time: number; over: boolean; long: number; fast: number };

export const LANE_W = 0.95;
const ROW = 9, FIRST = 14, JUMP = 5.4, FALL = 14, CLEAR = 0.32;
export const BEST_EXTRA_S = 6;

export function seeded(seed: number) { let n = (seed * 7919 + 17) % 2147483647; return () => (n = (n * 16807) % 2147483647) / 2147483647; }

export const newRun = (level: number): Run => ({ z: 0, lane: 0, x: 0, y: 0, vy: 0, want: 0, mud: 0, bones: 0, trip: 0, time: 0, over: false, long: 176, fast: Math.min(11, 7.8 + level * 0.12) });

export function course(level: number, long: number, rand = seeded(level + 1)): Bit[] {
  const bits: Bit[] = [];
  const put = (kind: Kind, lane: number, z: number, y = 0) => bits.push({ kind, lane: lane as Lane, z, y, gone: false });
  const any = () => Math.floor(rand() * 3) - 1;
  for (let z = FIRST, i = 0; z < long - 10; z += ROW, i++) {
    const open = any(), others = [-1, 0, 1].filter((l) => l !== open), pick = rand();
    if (i % 4 === 3) {
      for (const l of [-1, 0, 1]) put('hurdle', l, z);
      for (let k = -1; k <= 1; k++) put('bone', open, z + k * 1.1, k ? 0.75 : 1.05);
    } else if (pick < 0.45) {
      put('tub', others[0], z);
      put(rand() < 0.5 && i > 2 ? 'tub' : 'hurdle', others[1], z);
      put('puddle', open, z);
    } else if (pick < 0.75) {
      put('hurdle', open, z);
      put('puddle', open, z + 4.3);
      put('tub', others[Math.floor(rand() * 2)], z);
    } else {
      put('puddle', open, z);
      for (let k = 0; k < 3; k++) put('bone', others[0], z - 1 + k * 1.1, 0.3);
      put('hurdle', others[1], z);
    }
    if (i % 2 === 0) for (let k = 0; k < 2; k++) put('bone', any(), z + 5.4 + k * 1.1, 0.3);
  }
  return bits;
}

export const steer = (r: Run, by: -1 | 1) => { r.lane = Math.max(-1, Math.min(1, r.lane + by)) as Lane; };
/** A jump asked for just before landing still counts. */
export const jump = (r: Run) => { r.want = 0.18; };

const grounded = (r: Run) => r.y <= 0;
const fall = (r: Run, dt: number) => {
  if (grounded(r)) return;
  r.y += r.vy * dt; r.vy -= FALL * dt;
  if (r.y <= 0) { r.y = 0; r.vy = 0; }
};
export function stepRun(r: Run, bits: Bit[], dt: number): { bit: Bit; hit: 'mud' | 'bone' | 'bump' | 'wash' }[] {
  const out: { bit: Bit; hit: 'mud' | 'bone' | 'bump' | 'wash' }[] = [];
  // A dog that crosses the line in the air still has to land.
  if (r.over) { fall(r, dt); return out; }
  r.time += dt;
  r.trip = Math.max(0, r.trip - dt);
  r.want = Math.max(0, r.want - dt);
  if (r.want > 0 && grounded(r)) { r.vy = JUMP; r.want = 0; r.y = 0.001; }
  fall(r, dt);
  const goal = r.lane * LANE_W;
  r.x += (goal - r.x) * (1 - Math.exp(-dt * 16));
  const was = r.z;
  r.z += dt * r.fast * (r.trip > 0 ? 0.45 : 1);
  for (const b of bits) {
    if (b.gone || b.z > r.z + 0.35 || b.z < was - 0.35 || Math.abs(b.lane * LANE_W - r.x) > 0.52) continue;
    if (b.kind === 'bone') { if (Math.abs(b.y - 0.3 - r.y) > 0.65) continue; r.bones++; }
    else if (b.kind === 'tub') { r.mud = Math.max(0, r.mud - 20); r.trip = 0.45; }
    else if (r.y > CLEAR) continue;
    else if (b.kind === 'puddle') r.mud = Math.min(100, r.mud + 12);
    else { r.mud = Math.max(0, r.mud - 6); r.trip = 0.6; }
    b.gone = true;
    out.push({ bit: b, hit: b.kind === 'puddle' ? 'mud' : b.kind === 'tub' ? 'wash' : b.kind === 'bone' ? 'bone' : 'bump' });
  }
  if (r.z >= r.long) r.over = true;
  return out;
}

export const extraOf = (mud: number) => Math.round((mud / 100) * BEST_EXTRA_S);
/** The first room is all shaking; after that every second one starts outdoors. */
export const runBefore = (room: number) => room % 2 === 1;
