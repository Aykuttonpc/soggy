import assert from 'node:assert/strict';
import { test } from 'node:test';
import { course, extraOf, jump, newRun, steer, stepRun, type Bit, type Lane, type Run } from './run.ts';

/** Plays a whole run; the driver looks at what is coming the way a player would. */
function drive(level: number, driver: (r: Run, near: Bit[]) => void) {
  const r = newRun(level), bits = course(level, r.long), hits: Record<string, number> = { mud: 0, bone: 0, bump: 0, wash: 0 };
  while (!r.over && r.time < 90) {
    driver(r, bits.filter((b) => !b.gone && b.z > r.z && b.z < r.z + 7));
    for (const h of stepRun(r, bits, 1 / 60)) hits[h.hit]++;
  }
  return { r, hits };
}

const careful = (r: Run, near: Bit[]) => {
  const solid = near.filter((b) => b.kind === 'hurdle' || b.kind === 'tub'), row = Math.min(...solid.map((b) => b.z));
  const at = (l: number) => solid.find((b) => b.lane === l && b.z < row + 0.5)?.kind;
  const lanes = [-1, 0, 1].sort((a, b) => Math.abs(a - r.lane) - Math.abs(b - r.lane));
  const puddle = near.find((b) => b.kind === 'puddle' && at(b.lane) !== 'tub');
  const goal = puddle ? puddle.lane : lanes.find((l) => !at(l)) ?? lanes.find((l) => at(l) === 'hurdle')!;
  if (goal !== r.lane) steer(r, goal > r.lane ? 1 : -1);
  if (at(goal) === 'hurdle' && row - r.z < 2.6 && row - r.z > 0.6) jump(r);
};

test('a careful player gets through every course clean and dirty', () => {
  for (let level = 0; level < 40; level++) {
    const { r, hits } = drive(level, careful);
    assert.ok(r.over);
    assert.equal(hits.bump + hits.wash, 0, `level ${level}: ${JSON.stringify(hits)}`);
    assert.ok(r.mud >= 60, `level ${level}: mud ${r.mud}`);
    assert.ok(r.time > 14 && r.time < 28, `${r.time}`);
  }
});

test('doing nothing bumps into things but still reaches the house', () => {
  const { r, hits } = drive(1, () => {});
  assert.ok(r.over && hits.bump > 2);
});

test('no row is closed by tubs, which cannot be jumped', () => {
  for (let level = 0; level < 60; level++) {
    const rows = new Map<number, Set<Lane>>();
    for (const b of course(level, 176)) if (b.kind === 'tub') rows.set(b.z, (rows.get(b.z) ?? new Set()).add(b.lane));
    for (const lanes of rows.values()) assert.ok(lanes.size < 3);
  }
});

test('the dog stays on the track and mud turns into time', () => {
  const r = newRun(0);
  for (let i = 0; i < 5; i++) steer(r, 1);
  assert.equal(r.lane, 1);
  assert.deepEqual([extraOf(0), extraOf(50), extraOf(100)], [0, 3, 6]);
});

test('a dog that crosses the line in the air lands', () => {
  const r = newRun(0);
  r.z = r.long - 0.5;
  jump(r);
  for (let i = 0; i < 8; i++) stepRun(r, [], 1 / 60);
  assert.ok(r.over && r.y > 0);
  for (let i = 0; i < 90; i++) stepRun(r, [], 1 / 60);
  assert.equal(r.y, 0);
});
