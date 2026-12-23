import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drew, due, newPace, shouldWait } from './pace.ts';

/** Plays 10 seconds on a phone that needs `cost` ms per picture. */
function play(cost: number) {
  const p = newPace();
  let now = 0, queue = 0, worst = 0, ticks = 0, drawn = 0;
  while (now < 10000) {
    ticks++;
    if (due(p, now)) {
      const wait = shouldWait(p);
      queue += cost; drawn++;
      worst = Math.max(worst, queue);
      if (wait) { const ms = queue; now += ms; queue = 0; drew(p, now, ms); } else drew(p, now, null);
    }
    now += 16.7;
    queue = Math.max(0, queue - 16.7);
  }
  return { ticks, drawn, worst };
}

test('a quick phone draws every frame', () => {
  const r = play(5);
  assert.equal(r.drawn, r.ticks);
});
test('a slower phone never falls far behind', () => {
  for (const cost of [20, 30, 45, 70]) assert.ok(play(cost).worst < 1100, String(cost));
});
test('a crawling phone still leaves most of the time to the game', () => {
  const r = play(900);
  assert.ok(r.drawn >= 2 && r.ticks > 300, JSON.stringify(r));
});
test('one hitch does not slow a quick phone down for good', () => {
  const p = newPace();
  drew(p, 0, 300); drew(p, 20, 5);
  drew(p, 40, 60);
  assert.ok(p.gap > 0);
  drew(p, 80, 6);
  assert.equal(p.gap, 0);
});
