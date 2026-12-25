import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUB, SHELVES, newWallet, owns, readWallet } from './shop.ts';
import { GOLD } from './idle.ts';
import { SKUS, STARTER, TREATS, goodsOf, grant, nameOf, sellsStarter, treatsIn } from './store.ts';

test('every payment gives its thing once, and wears nothing by itself', () => {
  assert.equal(new Set(SKUS).size, SKUS.length);
  for (const sku of SKUS) {
    const w = grant(newWallet(), sku), goods = goodsOf(sku);
    assert.match(sku, /^[a-z0-9_]+$/);
    assert.ok(nameOf(sku));
    assert.notDeepEqual(w, newWallet(), sku);
    assert.deepEqual(w.look, newWallet().look);
    if (goods) assert.ok(owns(w, ...goods));
    assert.equal(grant(w, sku), w, 'the store may say it twice');
    assert.deepEqual(readWallet(JSON.stringify(w)), w, 'it is still there after a restart');
  }
  assert.ok(grant(newWallet(), GOLD.sku).salon.gold);
  const w = newWallet();
  assert.equal(grant(w, 'something_else'), w);
});

test('treats can be bought again, and one receipt pays once', () => {
  const sku = TREATS[0].sku, one = grant(newWallet(), sku, 'a');
  assert.equal(one.treats, treatsIn(newWallet(), TREATS[0].hours));
  assert.equal(grant(one, sku, 'a'), one); assert.ok(grant(one, sku, 'b').treats > one.treats);
  const pack = grant(newWallet(), STARTER.sku);
  assert.ok(owns(pack, 'dog', 'coco') && sellsStarter(newWallet()) && !sellsStarter(pack));
});

test('a dog paid for under the club is kept on its own', () => {
  const w = grant({ ...newWallet(), club: true }, 'dog_rex');
  assert.ok(w.club);
  assert.ok(owns({ ...w, club: false }, 'dog', 'rex'));
});

test('the club costs less than its parts', () => {
  const sum = Object.values(SHELVES).flat().reduce((n, i) => n + (i.price && 'usd' in i.price ? Number(i.price.usd.slice(1)) : 0), 0);
  assert.ok(sum > Number(CLUB.usd.slice(1)));
});
