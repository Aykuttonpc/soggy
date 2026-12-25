import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dare, FRIENDS, HOME, linkOf, mayAsk, mine, readAsked } from './friends.ts';

const DAY = 86_400_000;

test('a game never recommends itself, and every other one has its own link', () => {
  assert.ok(FRIENDS.length >= 3);
  assert.ok(FRIENDS.every((f) => linkOf(f.id) !== mine('ios')));
  assert.equal(new Set(FRIENDS.map((f) => f.id)).size, FRIENDS.length);
});
test('a dare ends with a link the friend can open', () => {
  assert.match(dare('Beat that.', 'ios'), /^Beat that\.\nhttps:\/\/apps\.apple\.com\/app\/id\d{10}$/);
  assert.equal(dare('Beat that.', 'android'), `Beat that.\n${HOME}`);
});
test('a rating is asked on the second good moment, then not for 120 days', () => {
  assert.equal(mayAsk({ good: 1, at: 0 }, 900 * DAY), false);
  assert.equal(mayAsk({ good: 2, at: 0 }, 900 * DAY), true);
  assert.equal(mayAsk({ good: 9, at: 900 * DAY }, 1019 * DAY), false);
  assert.equal(mayAsk({ good: 9, at: 900 * DAY }, 1020 * DAY), true);
});
test('a broken note counts as a new player', () => {
  for (const t of [null, '', 'x', '{}', 'null']) assert.deepEqual(readAsked(t), { good: 0, at: 0 });
});
