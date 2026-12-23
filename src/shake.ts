/** The rubbing: turns a finger's left-right strokes into a rhythm, and the rhythm into power. */

// Strokes per second a wet dog feels good at. A real one shakes about five times a second.
export const NATURAL = 5;
const WIDTH = 1.7;
const MIN_STROKE = 16;
const CHARGE_S = 2.4;
const FORGET_S = 0.42;

export type Shake = {
  rate: number; power: number; charge: number;
  dir: -1 | 0 | 1; edge: number; last: number; now: number;
  aimX: number; aimY: number; strokes: number; blasts: number;
};

export const newShake = (): Shake => ({ rate: 0, power: 0, charge: 0, dir: 0, edge: 0, last: -9, now: 0, aimX: 0, aimY: 0, strokes: 0, blasts: 0 });

export type Feel = 'still' | 'slow' | 'good' | 'fast';
export const fit = (rate: number) => Math.exp(-(((rate - NATURAL) / WIDTH) ** 2));
export const feel = (rate: number): Feel => (rate < 0.8 ? 'still' : fit(rate) > 0.55 ? 'good' : rate < NATURAL ? 'slow' : 'fast');

export function touch(s: Shake, x: number) { s.dir = 0; s.edge = x; }

/** x is in points; ax and ay say where on the screen the finger is, from -1 to 1. t is the real time in seconds. Returns true when a stroke ends. */
export function rub(s: Shake, x: number, ax: number, ay: number, t = s.now): boolean {
  s.aimX += (ax - s.aimX) * 0.12;
  s.aimY += (ay - s.aimY) * 0.12;
  const moved = x - s.edge;
  if (s.dir === 0) {
    if (Math.abs(moved) > MIN_STROKE) { s.dir = moved > 0 ? 1 : -1; s.edge = x; }
    return false;
  }
  if (moved * s.dir > 0) { s.edge = x; return false; }
  if (Math.abs(moved) < MIN_STROKE) return false;
  s.dir = moved > 0 ? 1 : -1;
  s.edge = x;
  const gap = t - s.last;
  s.last = t;
  s.strokes += 1;
  const rate = gap > 1 ? 1.2 : Math.min(14, 1 / Math.max(gap, 0.03));
  s.rate += (rate - s.rate) * 0.4;
  return true;
}

/** Moves time on. Returns true at the moment a big one goes off. */
export function step(s: Shake, dt: number, t = s.now + dt): boolean {
  s.now = t;
  if (s.now - s.last > FORGET_S) s.rate *= Math.exp(-dt * 5);
  const match = fit(s.rate);
  // Rubbing too fast still throws some mud, or the first tries would feel broken.
  const goal = s.rate < 0.8 ? 0 : Math.max(match, 0.32);
  s.power += (goal - s.power) * (1 - Math.exp(-dt * (goal > s.power ? 2.6 : 3.8)));
  s.charge = match > 0.55 ? s.charge + (dt * match) / CHARGE_S : Math.max(0, s.charge - dt * 0.25);
  if (s.charge < 1) return false;
  s.charge = 0;
  s.blasts += 1;
  return true;
}
