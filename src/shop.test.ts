import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AD_EVERY, SHELVES, adDue, buyWithTreats, itemOf, newWallet, owns, payFor, readWallet, unlock, watchFor, wear, type Shelf } from './shop.ts';

test('every shelf fits on one screen and starts with something free', () => {
  for (const list of Object.values(SHELVES)) {
    assert.ok(list.length <= 8);
    assert.equal(list[0].price, null);
    assert.equal(new Set(list.map((i) => i.id)).size, list.length);
  }
});

test('treats buy only what they can pay for, and only once', () => {
  const poor = { ...newWallet(), treats: 119 };
  assert.equal(buyWithTreats(poor, 'dog', 'pepper'), null);
  const rich = buyWithTreats({ ...poor, treats: 130 }, 'dog', 'pepper')!;
  assert.equal(rich.treats, 10);
  assert.equal(rich.look.dog, 'pepper');
  assert.equal(buyWithTreats({ ...rich, treats: 999 }, 'dog', 'pepper'), null);
  assert.equal(buyWithTreats({ ...rich, treats: 9999 }, 'dog', 'rex'), null, 'a dollar item is never sold for treats');
});

test('the same name on two shelves is two things', () => {
  const w = unlock(newWallet(), 'room', 'spooky');
  assert.ok(owns(w, 'room', 'spooky'));
  assert.ok(!owns(w, 'muck', 'gold'));
  assert.equal(wear(w, 'muck', 'gold').look.muck, 'mixed');
});

test('videos add up to the item', () => {
  let w = newWallet();
  for (let i = 0; i < 2; i++) w = watchFor(w, 'dog', 'gus');
  assert.ok(!owns(w, 'dog', 'gus'));
  w = watchFor(w, 'dog', 'gus');
  assert.equal(w.look.dog, 'gus');
});

test('the club opens everything and stops the ads', () => {
  const w = { ...newWallet(), club: true, rooms: AD_EVERY };
  for (const [shelf, list] of Object.entries(SHELVES)) for (const i of list) assert.ok(owns(w, shelf as Shelf, i.id));
  assert.ok(!adDue(w));
  assert.ok(adDue({ ...w, club: false }));
  assert.ok(!adDue({ ...w, club: false, noAds: true }));
  assert.ok(!adDue(newWallet()));
});

test('the first dog comes within a handful of rooms', () => {
  const price = itemOf('dog', 'pepper').price as { treats: number };
  const rooms = price.treats / payFor(true, 60);
  assert.ok(rooms > 2 && rooms < 6, `${rooms}`);
});

test('a save survives the trip, and a damaged one starts over', () => {
  const w = { ...unlock(newWallet(), 'dog', 'rex'), treats: 77 };
  assert.deepEqual(readWallet(JSON.stringify(w)), w);
  for (const bad of [null, '', '{', 'null', '[]', '{"treats":"9","look":5,"own":{}}']) assert.deepEqual(readWallet(bad), newWallet());
  assert.equal(readWallet('{"look":{"dog":"rex"}}').look.dog, 'biscuit', 'nothing is worn without being owned');
});
