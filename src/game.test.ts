import assert from 'node:assert/strict';
import { test } from 'node:test';
import { behindDog, besideDog, covered, land, newDirt, stain, throwDrop, type Side } from './room.ts';
import { CAT_WAKES, ROUND_S, passed, reached, roundOf, thingsOf, type Tally } from './rounds.ts';
import { NATURAL, feel, newShake, rub, step, touch } from './shake.ts';

function seeded(seed: number) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

/** Rubs at a steady rate for a whole round, the way a finger would. */
export function play(n: number, rate: number, ax: number, ay: number, seed = 5) {
  const r = roundOf(n), things = thingsOf(r), rand = seeded(seed), s = newShake();
  const t: Tally = { dirt: newDirt(), cake: 0, cat: 0, blasts: 0 };
  let owed = 0;
  const drop = (big: boolean) => {
    const hit = land(throwDrop(s.aimX, s.aimY, rand), things);
    if (!hit || hit.on === 'glass') return;
    if (hit.on === 'cake' || hit.on === 'cat') t[hit.on]++;
    else { const r = big ? 0.17 + rand() * 0.16 : 0.08 + rand() * 0.12; stain(t.dirt, hit.on as Side, hit, hit.on === 'back' ? besideDog(hit.x, hit.y, r) : r); }
  };
  touch(s, 0);
  const dt = 1 / 60;
  for (let time = 0; time < ROUND_S; time += dt) {
    rub(s, 60 * Math.sin(Math.PI * rate * time), ax, ay);
    if (step(s, dt)) { t.blasts++; for (let i = 0; i < 46; i++) drop(true); }
    owed += s.power * s.power * 34 * dt;
    while (owed >= 1) { owed--; drop(false); }
  }
  return { r, t, s, mess: Math.round(covered(t.dirt) * 100) };
}

test('the natural rhythm beats rubbing slowly or wildly', () => {
  const good = play(0, NATURAL, 0, 0), slow = play(0, 2, 0, 0), wild = play(0, 10, 0, 0);
  assert.equal(feel(good.s.rate), 'good');
  assert.equal(feel(slow.s.rate), 'slow');
  assert.equal(feel(wild.s.rate), 'fast');
  assert.ok(good.mess > 1.6 * slow.mess && good.mess > 1.6 * wild.mess, `${good.mess} ${slow.mess} ${wild.mess}`);
  assert.ok(wild.mess > 3);
});

test('a finger that rests lets the power go', () => {
  const s = newShake();
  touch(s, 0);
  for (let t = 0; t < 3; t += 1 / 60) { rub(s, 60 * Math.sin(Math.PI * 5 * t), 0, 0); step(s, 1 / 60); }
  assert.ok(s.power > 0.7);
  for (let t = 0; t < 2; t += 1 / 60) step(s, 1 / 60);
  assert.ok(s.power < 0.1);
  assert.equal(feel(s.rate), 'still');
});

test('rubbing on one side dirties that side', () => {
  const left = play(0, NATURAL, -0.8, 0).t;
  assert.ok(covered(left.dirt, 'left') > 3 * covered(left.dirt, 'right'));
});

test('the wall behind the dog stays clean', () => {
  const rand = seeded(3);
  for (let i = 0; i < 5000; i++) {
    const hit = land(throwDrop(0, 0, rand), {});
    if (hit?.on === 'back') assert.ok(!behindDog(hit.x, hit.y));
  }
});

test('aiming low wakes the cat, aiming high lets it sleep', () => {
  assert.ok(play(3, NATURAL, -0.6, -0.4).t.cat >= CAT_WAKES);
  assert.ok(play(3, NATURAL, -0.6, 0.35).t.cat < CAT_WAKES);
});

test('every round can be won with a good rhythm and aim, and none by rubbing slowly', () => {
  for (let n = 0; n < 10; n++) {
    const g = roundOf(n).goal, side = g.kind === 'cake' ? roundOf(n).cake : g.kind === 'side' ? (g.side === 'left' ? -1 : 1) : 0;
    const ax = side * 0.6, ay = roundOf(n).quiet ? 0.35 : 0;
    const best = play(n, NATURAL, ax, ay);
    console.log(n, g.kind, reached(best.r, best.t), '/', g.need, 'cat', best.t.cat, 'mess', best.mess, 'blasts', best.t.blasts);
    assert.ok(passed(best.r, best.t), `round ${n}: ${reached(best.r, best.t)} of ${g.need}, cat ${best.t.cat}/${CAT_WAKES}`);
    const lazy = play(n, 2, ax, ay);
    assert.ok(!passed(lazy.r, lazy.t), `round ${n} is won too easily`);
  }
});

test('separate swipes shake the dog too, and a tap does not', () => {
  const s = newShake();
  touch(s, 100);
  assert.equal(rub(s, 108, 0, 0, 0), false);
  let strokes = 0;
  for (let i = 0; i < 8; i++) {
    const right = i % 2 === 0;
    touch(s, right ? 100 : 300);
    for (let k = 1; k <= 5; k++) if (rub(s, right ? 100 + k * 40 : 300 - k * 40, 0, 0, i * 0.2 + k * 0.03)) strokes++;
  }
  assert.equal(strokes, 8);
  assert.equal(feel(s.rate), 'good');
});
