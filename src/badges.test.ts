import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BADGES, badgePay, nearOf, readyIn, rowsOf, takeBadge } from './badges.ts';
import { plan } from './nudge.ts';
import { newWallet, readWallet } from './shop.ts';
import { addUp, noTotals } from './tasks.ts';

test('badges fit on one screen and only get harder and richer', () => {
  assert.equal(BADGES.length, 8);
  for (const b of BADGES) {
    assert.equal(b.at.length, 3);
    assert.ok(b.at[0] < b.at[1] && b.at[1] < b.at[2]);
    for (const n of b.at) assert.ok(b.what(n).length <= 26, b.what(n));
  }
  for (const rate of [0, 50, 9000]) assert.ok(badgePay(0, rate) < badgePay(1, rate) && badgePay(1, rate) < badgePay(2, rate));
});

test('totals add up, except the ones that are records', () => {
  let t = addUp(noTotals(), { rooms: 1, combo: 20, mess: 60 });
  t = addUp(t, { rooms: 1, combo: 12, mess: 70 });
  assert.deepEqual([t.rooms, t.combo, t.mess], [2, 20, 70]);
});

test('a save from before the badges keeps everything and can take what it earned', () => {
  const w = readWallet(JSON.stringify({ treats: 90, rooms: 60, club: true, streak: { days: 4, last: 9 } }));
  assert.equal(w.treats, 90);
  assert.equal(readyIn(w), 2);
  const one = takeBadge(w, 'rooms')!, two = takeBadge(one.wallet, 'rooms')!;
  assert.equal(two.wallet.treats, 90 + one.row.pay + two.row.pay);
  assert.equal(takeBadge(two.wallet, 'rooms'), null, 'the third step is not earned yet');
  assert.equal(readWallet(JSON.stringify(two.wallet)).badges.rooms, 2);
  assert.equal(takeBadge(w, 'nope'), null);
});

test('a damaged badge list is ignored', () => {
  const w = readWallet(JSON.stringify({ badges: { rooms: 99, x: 4, blast: 'a' }, totals: { rooms: -5, blast: 7 } }));
  assert.equal(w.badges.rooms, 3);
  assert.ok(!('x' in w.badges) && !w.badges.blast);
  assert.deepEqual([w.totals.rooms, w.totals.blast], [0, 7]);
  assert.equal(rowsOf(w)[0].all, true);
});

test('the nearest badge is shown, and a reminder names it', () => {
  assert.equal(nearOf(newWallet()), null);
  const near = nearOf(readWallet(JSON.stringify({ totals: { runs: 4, blast: 3 } })))!;
  assert.equal(near.id, 'runs');
  const now = new Date(2026, 11, 23, 12), list = plan(now, 3, { days: 2, last: 3 }, { closes: 0, made: '1', rate: 5 }, near);
  assert.ok(list.some((n) => n.title.includes('Mud Runner') && n.body.includes('4 of 5')));
});
