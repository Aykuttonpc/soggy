import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GUESTS, dayOf, giftOf, goldAt, guestOf, medalOf, shareText, visit } from './daily.ts';
import { plan } from './nudge.ts';
import { crew, dogOf, income, newWallet, readWallet } from './shop.ts';
import { FIRST_TASKS, TASKS, payOf, progress, sayOf, wantOf } from './tasks.ts';

test('a new guest dog comes every day and the list starts over', () => {
  assert.equal(new Set(GUESTS.map((_, d) => guestOf(d).dog.id)).size, GUESTS.length);
  assert.equal(guestOf(GUESTS.length), guestOf(0));
  assert.equal(dayOf(new Date(2026, 11, 24, 0, 1)) - dayOf(new Date(2026, 11, 23, 23, 59)), 1);
  for (const g of GUESTS) assert.equal(dogOf({ dog: g.dog.id, muck: 'mixed', room: 'mixed' }), g.dog);
});

test('medals follow the score, and the share text names the dog', () => {
  const g = GUESTS[0];
  assert.deepEqual([0, g.par, goldAt(g)].map((s) => medalOf(g, s)), ['bronze', 'silver', 'gold']);
  assert.match(shareText(0, 1), /Noodle/);
});

test('one missed day is free, and a long break costs half the streak', () => {
  let s = visit({ days: 0, last: 0 }, 5);
  assert.deepEqual(s, { days: 1, last: 5 });
  assert.equal(visit(s, 5), s);
  s = visit(s, 7);
  assert.equal(s.days, 2);
  assert.equal(visit({ days: 10, last: 7 }, 20).days, 6);
});

test('gifts and jobs grow with the salon', () => {
  assert.ok(giftOf(7, 0) > giftOf(6, 0));
  assert.ok(giftOf(3, 1e6) > giftOf(3, 0));
  assert.ok(payOf(0, 1e6) > payOf(0, 0));
});

test('jobs add up, pay once and never ask for the impossible', () => {
  let r = progress(FIRST_TASKS, 3, { blast: 3 });
  assert.deepEqual([r.open[0], r.done], [{ k: 0, at: 3 }, []]);
  r = progress(r.open, r.next, { blast: 9 });
  assert.deepEqual([r.open[0], r.next, r.done], [{ k: 3, at: 0 }, 4, [0]]);
  const mess = TASKS.findIndex((t) => t.of === 'mess');
  assert.equal(wantOf(mess + TASKS.length * 9), 75);
  assert.equal(progress([{ k: mess, at: 40 }], 20, { mess: 30 }).open[0].at, 40);
  for (let k = 0; k < TASKS.length * 5; k++) assert.ok(sayOf(k).length <= 34, sayOf(k));
});

test('guest dogs help in the salon, and a broken save falls back to a clean one', () => {
  const w = newWallet();
  w.salon.levels[0] = 5;
  const more = { ...w, friends: ['guest-noodle'] };
  assert.equal(crew(more), crew(w) + 1);
  assert.ok(income(more) > income(w));
  const full = { ...more, streak: { days: 3, last: 4 }, daily: { day: 4, score: 900 }, tasks: [{ k: 1, at: 1 }, { k: 2, at: 0 }, { k: 3, at: 0 }], nextTask: 4, nudge: 'on' as const };
  assert.deepEqual(readWallet(JSON.stringify(full)), full);
  const bad = readWallet(JSON.stringify({ ...full, friends: ['x', 4], tasks: [{ k: 9, at: 1 }, null, 3], nudge: 'yes', daily: 'no', streak: null }));
  assert.deepEqual([bad.friends, bad.tasks, bad.nextTask, bad.nudge, bad.daily, bad.streak], [[], FIRST_TASKS, 3, 'new', { day: -1, score: 0 }, { days: 0, last: 0 }]);
});

test('reminders are few, by day, and in order', () => {
  for (let h = 0; h < 24; h++) for (const open of [2, 4, 8, 12, 24]) {
    const now = new Date(2026, 11, 23, h, 15), list = plan(now, 3, { days: 2, last: 3 }, { closes: now.getTime() + open * 36e5, made: '1.2K', rate: 5 });
    assert.ok(list.length <= 4);
    list.forEach((n, i) => {
      assert.ok(n.at > (i ? list[i - 1].at : now) && n.at.getHours() >= 10 && n.at.getHours() < 21);
    });
  }
});
