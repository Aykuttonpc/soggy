/** The room as numbers: where a flying drop lands, and how much of the white is gone. */

export const W = 1.5, H = 5.2, BACK = -1.5, FRONT = 1.3;
export const DOG = { x: 0, y: 1.15, z: 0 };
export type Side = 'back' | 'left' | 'right' | 'floor';
export type Thing = 'cake' | 'cat';
export type Spot = { x: number; y: number; z: number; r: number };
export type Things = Partial<Record<Thing, Spot>>;
export type Landing = { on: Side | Thing | 'glass'; x: number; y: number; z: number; far: number };

/** Direction of one drop. Rubbing in the middle throws all around; rubbing off to one side throws there. */
export function throwDrop(aimX: number, aimY: number, rand: () => number) {
  const a = rand() * Math.PI * 2;
  const pull = Math.min(1, Math.hypot(aimX, aimY)) * 2.1;
  const long = Math.hypot(aimX, aimY) || 1;
  const x = Math.cos(a) + (aimX / long) * pull;
  const y = Math.sin(a) + 0.25 + (aimY / long) * pull;
  const n = Math.hypot(x, y) || 1;
  return { x: x / n, y: y / n, z: -1.15 + rand() * 1.75 };
}

/** The dog's outline as the wall behind it sees it: nothing lands there, so a clean dog is left on the wall. */
export function behindDog(x: number, y: number): boolean {
  const e = (cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  return e(0, 0.95, 0.68, 0.75) || e(0, 2, 0.56, 0.52) || e(-0.66, 1.88, 0.17, 0.46) || e(0.66, 1.88, 0.17, 0.46) || (y < 0.6 && Math.abs(x) < 0.5);
}

/** Shrinks a splat on the back wall until it no longer runs into the dog's outline. */
export function besideDog(x: number, y: number, r: number): number {
  const touches = (q: number) => { for (let a = 0; a < 12; a++) if (behindDog(x + q * Math.cos(a * 0.5236), y + q * Math.sin(a * 0.5236))) return true; return false; };
  while (r > 0.05 && touches(r)) r *= 0.8;
  return r;
}

export function land(d: { x: number; y: number; z: number }, things: Things): Landing | null {
  let best: Landing | null = null;
  const offer = (on: Landing['on'], t: number) => {
    if (t > 0.05 && (!best || t < best.far)) best = { on, x: DOG.x + d.x * t, y: DOG.y + d.y * t, z: DOG.z + d.z * t, far: t };
  };
  if (d.z < 0) offer('back', (BACK - DOG.z) / d.z);
  if (d.x < 0) offer('left', (-W - DOG.x) / d.x);
  if (d.x > 0) offer('right', (W - DOG.x) / d.x);
  if (d.y < 0) offer('floor', (0 - DOG.y) / d.y);
  if (d.z > 0) offer('glass', (FRONT - DOG.z) / d.z);
  for (const [name, s] of Object.entries(things) as [Thing, Spot][]) {
    const ox = DOG.x - s.x, oy = DOG.y - s.y, oz = DOG.z - s.z;
    const a = d.x * d.x + d.y * d.y + d.z * d.z, b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - s.r * s.r;
    const q = b * b - a * c;
    if (q > 0) offer(name, (-b - Math.sqrt(q)) / a);
  }
  const hit = best as Landing | null;
  if (!hit || hit.y > H) return null;
  if (hit.on === 'back' && behindDog(hit.x, hit.y)) return null;
  return hit;
}

const CELL = 0.125;
const COLS = Math.round((2 * W) / CELL), ROWS = Math.round(4 / CELL), DEEP = Math.round((FRONT - BACK) / CELL);
const SIZE: Record<Side, [number, number]> = { back: [COLS, ROWS], left: [DEEP, ROWS], right: [DEEP, ROWS], floor: [COLS, DEEP] };

export type Dirt = Record<Side, Uint8Array>;
export const newDirt = (): Dirt => ({ back: new Uint8Array(COLS * ROWS), left: new Uint8Array(DEEP * ROWS), right: new Uint8Array(DEEP * ROWS), floor: new Uint8Array(COLS * DEEP) });

const flat = (on: Side, p: { x: number; y: number; z: number }): [number, number] =>
  on === 'back' ? [p.x + W, p.y] : on === 'floor' ? [p.x + W, p.z - BACK] : [p.z - BACK, p.y];

export function stain(dirt: Dirt, on: Side, at: { x: number; y: number; z: number }, r: number) {
  const [cols, rows] = SIZE[on];
  const [u, v] = flat(on, at);
  for (let i = Math.max(0, Math.floor((u - r) / CELL)); i <= Math.min(cols - 1, (u + r) / CELL); i++)
    for (let j = Math.max(0, Math.floor((v - r) / CELL)); j <= Math.min(rows - 1, (v + r) / CELL); j++)
      if (Math.hypot((i + 0.5) * CELL - u, (j + 0.5) * CELL - v) < r) dirt[on][j * cols + i] = 1;
}

// The dog's own shadow stays clean, so it must not count against the player.
const OPEN_BACK = (() => {
  let n = 0;
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (!behindDog((i + 0.5) * CELL - W, (j + 0.5) * CELL)) n++;
  return n;
})();

export function covered(dirt: Dirt, on?: Side): number {
  const sides: Side[] = on ? [on] : ['back', 'left', 'right', 'floor'];
  let hit = 0, all = 0;
  for (const s of sides) {
    for (const c of dirt[s]) hit += c;
    all += s === 'back' ? OPEN_BACK : dirt[s].length;
  }
  return Math.min(1, hit / all);
}
